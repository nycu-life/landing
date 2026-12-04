package wishes

import (
	"bytes"
	"context"
	"crypto"
	"crypto/rsa"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math/big"
	"net/http"
	"strings"
	"sync"
	"time"
)

// Request-bound JWTs from the Super App BFF. Each request carries a short-lived
// RS256 token signed with the BFF's JWT key (published at its JWKS) that names
// the request's method, path with query, and body hash, plus a single-use jti.
// The end-user actor comes from the signed sub claim, never from a header.
// The shared bearer token in WISH_SERVICE_CLIENTS keeps working alongside.
const (
	// BFFAudience is the aud the BFF must put in tokens for this API.
	BFFAudience = "wish-api"
	// BFFAuthorizedParty is the azp the BFF must put in its tokens.
	BFFAuthorizedParty = "super-app-bff"
	// bffServiceName is the actor namespace of signed requests. It equals the
	// BFF's shared-token client name (WISH_SERVICE_CLIENTS=superapp:…) so an
	// app user keeps the same wishes, rate limit and +1 state when the BFF
	// switches from the shared token to signed requests.
	bffServiceName = "superapp"

	bffMaxLifetime   = 60 * time.Second
	bffLeeway        = 10 * time.Second
	bffMaxBodyBytes  = 64 << 10
	bffMaxTokenBytes = 8 << 10
	bffMaxJTILength  = 64
	bffMaxReplays    = 100_000

	bffKeySetTTL     = 10 * time.Minute
	bffKeySetRefetch = 30 * time.Second
)

var (
	errBFFInvalid     = errors.New("invalid service credentials")
	errBFFUnavailable = errors.New("service authorization is temporarily unavailable")
	b64url            = base64.RawURLEncoding
)

// BFFVerifier verifies the BFF's request-bound JWTs.
type BFFVerifier struct {
	issuer string
	keys   *bffKeySet

	mu     sync.Mutex
	seen   map[string]int64 // jti -> exp (unix seconds)
	pruned int64
}

// Trusted Super App BFFs, chosen by ENVIRONMENT (the same names and values
// as the other NYCU LIFE services).
const (
	productionBFFIssuer  = "https://app-api.nycu.one"
	developmentBFFIssuer = "https://app-api.dev.nycu.one"
	bffJWKSPath          = "/.well-known/jwks.json"
)

// NewBFFVerifierForEnvironment picks the trusted BFF from ENVIRONMENT:
// production trusts the production BFF, development and test trust the dev
// BFF. Unset or empty disables signed requests (nil, nil), so a pod deployed
// before ENVIRONMENT is set never trusts the dev BFF. Any other value is an
// error so the API never starts with a mistyped environment.
func NewBFFVerifierForEnvironment(environment string) (*BFFVerifier, error) {
	var issuer string
	switch strings.ToLower(strings.TrimSpace(environment)) {
	case "":
		return nil, nil
	case "production":
		issuer = productionBFFIssuer
	case "development", "test":
		issuer = developmentBFFIssuer
	default:
		return nil, errors.New("ENVIRONMENT must be one of development, test, or production")
	}
	return newBFFVerifier(issuer, &bffKeySet{url: issuer + bffJWKSPath}), nil
}

// Issuer is the trusted BFF's iss.
func (v *BFFVerifier) Issuer() string { return v.issuer }

func newBFFVerifier(issuer string, keys *bffKeySet) *BFFVerifier {
	return &BFFVerifier{issuer: issuer, keys: keys, seen: map[string]int64{}}
}

// WithBFFVerifier accepts BFF-signed requests in addition to shared tokens.
func WithBFFVerifier(verifier *BFFVerifier) HandlerOption {
	return func(h *Handler) { h.bff = verifier }
}

type bffClaims struct {
	Issuer     string      `json:"iss"`
	Audience   bffAudience `json:"aud"`
	AZP        string      `json:"azp"`
	Subject    *string     `json:"sub"`
	Method     string      `json:"method"`
	Path       string      `json:"path"`
	BodySHA256 string      `json:"body_sha256"`
	ID         string      `json:"jti"`
	IssuedAt   int64       `json:"iat"`
	NotBefore  int64       `json:"nbf"`
	Expires    int64       `json:"exp"`
}

// bffAudience is a JWT aud: a string or a list.
type bffAudience []string

func (a *bffAudience) UnmarshalJSON(raw []byte) error {
	var one string
	if json.Unmarshal(raw, &one) == nil {
		*a = bffAudience{one}
		return nil
	}
	var many []string
	if err := json.Unmarshal(raw, &many); err != nil {
		return err
	}
	*a = many
	return nil
}

// signedService is a verified BFF request, kept on the request context.
type signedService struct {
	subject    string
	hasSubject bool
}

type signedServiceKey struct{}

func signedServiceFrom(r *http.Request) (signedService, bool) {
	value, ok := r.Context().Value(signedServiceKey{}).(signedService)
	return value, ok
}

// looksLikeJWT reports whether a bearer credential is a compact JWS: three
// base64url segments whose header is a JSON object with an alg.
func looksLikeJWT(token string) bool {
	parts := strings.Split(token, ".")
	if len(parts) != 3 {
		return false
	}
	raw, err := b64url.DecodeString(parts[0])
	if err != nil {
		return false
	}
	var header struct {
		Alg string `json:"alg"`
	}
	return json.Unmarshal(raw, &header) == nil && header.Alg != ""
}

// verifySignedService authenticates BFF-signed requests before routing. A
// bearer credential that matches a shared service token, is not a JWT, or
// arrives while signed requests are disabled passes through unchanged, so
// every existing request behaves exactly as before. A JWT that fails any
// check is rejected with 401.
func (h *Handler) verifySignedService(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if h.bff == nil || r.URL.Path == "/api/wishes/auth/gate" {
			next.ServeHTTP(w, r)
			return
		}
		scheme, token, found := strings.Cut(r.Header.Get("Authorization"), " ")
		if !found || !strings.EqualFold(scheme, "Bearer") || !looksLikeJWT(token) {
			next.ServeHTTP(w, r)
			return
		}
		if _, _, shared := h.serviceClient(r); shared {
			next.ServeHTTP(w, r)
			return
		}
		body, err := io.ReadAll(io.LimitReader(r.Body, bffMaxBodyBytes+1))
		if err != nil {
			writeError(w, http.StatusBadRequest, "request body could not be read")
			return
		}
		if len(body) > bffMaxBodyBytes {
			writeError(w, http.StatusRequestEntityTooLarge, "request body is too large")
			return
		}
		_ = r.Body.Close()
		r.Body = io.NopCloser(bytes.NewReader(body))
		path := r.RequestURI
		if path == "" {
			path = r.URL.RequestURI()
		}
		ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
		claims, err := h.bff.verify(ctx, token, r.Method, path, body, h.now())
		cancel()
		if err != nil {
			if errors.Is(err, errBFFUnavailable) {
				h.logger.Error("wish API could not load BFF signing keys", "error", err)
				writeError(w, http.StatusServiceUnavailable, errBFFUnavailable.Error())
				return
			}
			h.logger.Warn("wish API rejected a signed service request", "reason", err.Error())
			w.Header().Set("WWW-Authenticate", `Bearer realm="wish-api", error="invalid_token"`)
			writeError(w, http.StatusUnauthorized, errBFFInvalid.Error())
			return
		}
		signed := signedService{}
		if claims.Subject != nil {
			signed.subject, signed.hasSubject = *claims.Subject, true
		}
		next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), signedServiceKey{}, signed)))
	})
}

func (v *BFFVerifier) verify(
	ctx context.Context,
	token, method, path string,
	body []byte,
	now time.Time,
) (bffClaims, error) {
	if len(token) > bffMaxTokenBytes {
		return bffClaims{}, fmt.Errorf("%w: token too large", errBFFInvalid)
	}
	parts := strings.Split(token, ".")
	var header struct {
		Alg string `json:"alg"`
		Kid string `json:"kid"`
	}
	rawHeader, err := b64url.DecodeString(parts[0])
	if err != nil || json.Unmarshal(rawHeader, &header) != nil {
		return bffClaims{}, fmt.Errorf("%w: header", errBFFInvalid)
	}
	if header.Alg != "RS256" || header.Kid == "" {
		return bffClaims{}, fmt.Errorf("%w: alg or kid", errBFFInvalid)
	}
	signature, err := b64url.DecodeString(parts[2])
	if err != nil {
		return bffClaims{}, fmt.Errorf("%w: signature encoding", errBFFInvalid)
	}
	key, err := v.keys.key(ctx, header.Kid, now)
	if err != nil {
		return bffClaims{}, err
	}
	digest := sha256.Sum256([]byte(parts[0] + "." + parts[1]))
	if rsa.VerifyPKCS1v15(key, crypto.SHA256, digest[:], signature) != nil {
		return bffClaims{}, fmt.Errorf("%w: signature", errBFFInvalid)
	}
	rawClaims, err := b64url.DecodeString(parts[1])
	if err != nil {
		return bffClaims{}, fmt.Errorf("%w: claims encoding", errBFFInvalid)
	}
	var claims bffClaims
	if err := json.Unmarshal(rawClaims, &claims); err != nil {
		return bffClaims{}, fmt.Errorf("%w: claims", errBFFInvalid)
	}
	if err := claims.check(v.issuer, method, path, body, now); err != nil {
		return bffClaims{}, err
	}
	if !v.useJTI(claims.ID, claims.Expires, now) {
		return bffClaims{}, fmt.Errorf("%w: replayed jti", errBFFInvalid)
	}
	return claims, nil
}

func sameString(a, b string) bool { return subtle.ConstantTimeCompare([]byte(a), []byte(b)) == 1 }

func (c bffClaims) check(issuer, method, path string, body []byte, now time.Time) error {
	bodyDigest := sha256.Sum256(body)
	invalid := func(claim string) error { return fmt.Errorf("%w: %s", errBFFInvalid, claim) }
	switch {
	case !sameString(c.Issuer, issuer):
		return invalid("iss")
	case len(c.Audience) != 1 || !sameString(c.Audience[0], BFFAudience):
		return invalid("aud")
	case !sameString(c.AZP, BFFAuthorizedParty):
		return invalid("azp")
	case !sameString(c.Method, method):
		return invalid("method")
	case !sameString(c.Path, path):
		return invalid("path")
	case !sameString(c.BodySHA256, hex.EncodeToString(bodyDigest[:])):
		return invalid("body_sha256")
	case c.ID == "" || len(c.ID) > bffMaxJTILength || !visibleASCII(c.ID):
		return invalid("jti")
	case c.IssuedAt == 0 || c.NotBefore == 0 || c.Expires == 0:
		return invalid("iat, nbf or exp")
	case c.Expires <= c.IssuedAt || c.Expires-c.IssuedAt > int64(bffMaxLifetime/time.Second):
		return invalid("lifetime")
	}
	leeway := int64(bffLeeway / time.Second)
	current := now.Unix()
	if current+leeway < c.NotBefore || current+leeway < c.IssuedAt || current-leeway >= c.Expires {
		return invalid("expired or not yet valid")
	}
	return nil
}

// useJTI records a jti until its exp (plus leeway) and reports whether it was
// unused. The API runs as a single replica, so an in-memory set suffices.
func (v *BFFVerifier) useJTI(jti string, expires int64, now time.Time) bool {
	v.mu.Lock()
	defer v.mu.Unlock()
	current := now.Unix()
	leeway := int64(bffLeeway / time.Second)
	if current-v.pruned >= 10 || len(v.seen) >= bffMaxReplays {
		for id, exp := range v.seen {
			if exp+leeway < current {
				delete(v.seen, id)
			}
		}
		v.pruned = current
	}
	if exp, used := v.seen[jti]; used && exp+leeway >= current {
		return false
	}
	if len(v.seen) >= bffMaxReplays {
		// Fail closed rather than forget unexpired jtis.
		return false
	}
	v.seen[jti] = expires
	return true
}

// bffKeySet caches the BFF's JWKS for ten minutes; an unknown kid fetches it
// again, at most every 30 seconds.
type bffKeySet struct {
	url    string
	client *http.Client

	mu      sync.Mutex
	keys    map[string]*rsa.PublicKey
	fetched time.Time
	tried   time.Time
}

func (k *bffKeySet) key(ctx context.Context, kid string, now time.Time) (*rsa.PublicKey, error) {
	k.mu.Lock()
	defer k.mu.Unlock()
	stale := now.Sub(k.fetched) > bffKeySetTTL
	if key, ok := k.keys[kid]; ok && !stale {
		return key, nil
	}
	if stale || now.Sub(k.tried) >= bffKeySetRefetch {
		k.tried = now
		keys, err := k.fetch(ctx)
		if err == nil {
			k.keys, k.fetched = keys, now
		} else if len(k.keys) == 0 {
			return nil, fmt.Errorf("%w: %v", errBFFUnavailable, err)
		}
	}
	if key, ok := k.keys[kid]; ok {
		return key, nil
	}
	return nil, fmt.Errorf("%w: unknown kid", errBFFInvalid)
}

func (k *bffKeySet) fetch(ctx context.Context) (map[string]*rsa.PublicKey, error) {
	client := k.client
	if client == nil {
		client = &http.Client{Timeout: 5 * time.Second}
	}
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, k.url, nil)
	if err != nil {
		return nil, err
	}
	request.Header.Set("Accept", "application/json")
	response, err := client.Do(request)
	if err != nil {
		return nil, err
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("JWKS returned HTTP %d", response.StatusCode)
	}
	return parseRSAJWKS(io.LimitReader(response.Body, 256<<10))
}

// parseRSAJWKS reads the RSA signing keys (2048 bits or more) of a JWKS.
func parseRSAJWKS(reader io.Reader) (map[string]*rsa.PublicKey, error) {
	var set struct {
		Keys []struct {
			Kty string `json:"kty"`
			Kid string `json:"kid"`
			Use string `json:"use"`
			Alg string `json:"alg"`
			N   string `json:"n"`
			E   string `json:"e"`
		} `json:"keys"`
	}
	if err := json.NewDecoder(reader).Decode(&set); err != nil {
		return nil, err
	}
	keys := map[string]*rsa.PublicKey{}
	for _, jwk := range set.Keys {
		if jwk.Kty != "RSA" || jwk.Kid == "" || (jwk.Use != "" && jwk.Use != "sig") ||
			(jwk.Alg != "" && jwk.Alg != "RS256") {
			continue
		}
		n, errN := b64url.DecodeString(jwk.N)
		e, errE := b64url.DecodeString(jwk.E)
		if errN != nil || errE != nil || len(e) == 0 || len(e) > 4 {
			continue
		}
		key := &rsa.PublicKey{N: new(big.Int).SetBytes(n), E: int(new(big.Int).SetBytes(e).Int64())}
		if key.N.BitLen() < 2048 || key.E < 3 {
			continue
		}
		keys[jwk.Kid] = key
	}
	if len(keys) == 0 {
		return nil, errors.New("JWKS has no RSA signing keys")
	}
	return keys, nil
}
