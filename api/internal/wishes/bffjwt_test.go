package wishes

import (
	"bytes"
	"crypto"
	"crypto/rand"
	"crypto/rsa"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"math/big"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

const testBFFIssuer = "https://app-api.dev.nycu.one"

var (
	testBFFNow    = time.Unix(1_800_000_000, 0)
	testBFFKey    = mustRSAKey()
	testBFFOther  = mustRSAKey()
	testJTICount  atomic.Int64
	testBFFDevice = "0f8fad5b-d9cb-469f-a165-70867728950e"
)

func mustRSAKey() *rsa.PrivateKey {
	key, err := rsa.GenerateKey(rand.Reader, 2048)
	if err != nil {
		panic(err)
	}
	return key
}

type bffTestEnv struct {
	handler http.Handler
	fetches *atomic.Int64
	clock   *time.Time
}

func jwksJSON(kid string, key *rsa.PublicKey) string {
	return fmt.Sprintf(`{"keys":[{"kty":"RSA","kid":%q,"use":"sig","alg":"RS256","n":%q,"e":%q}]}`,
		kid, b64url.EncodeToString(key.N.Bytes()), b64url.EncodeToString(big.NewInt(int64(key.E)).Bytes()))
}

func newBFFTestEnv(t *testing.T, store *fakeStore) bffTestEnv {
	t.Helper()
	fetches := &atomic.Int64{}
	jwks := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		fetches.Add(1)
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(jwksJSON("bff-1", &testBFFKey.PublicKey)))
	}))
	t.Cleanup(jwks.Close)
	handler := serviceHandler(t, store)
	clock := testBFFNow
	handler.now = func() time.Time { return clock }
	handler.bff = newBFFVerifier(testBFFIssuer, &bffKeySet{url: jwks.URL, client: jwks.Client()})
	return bffTestEnv{handler: handler.Routes(), fetches: fetches, clock: &clock}
}

type bffToken struct {
	key    *rsa.PrivateKey
	header map[string]any
	claims map[string]any
}

func newBFFToken(method, path, body string, sub any) bffToken {
	sum := sha256.Sum256([]byte(body))
	claims := map[string]any{
		"iss":         testBFFIssuer,
		"aud":         BFFAudience,
		"azp":         BFFAuthorizedParty,
		"method":      method,
		"path":        path,
		"body_sha256": hex.EncodeToString(sum[:]),
		"jti":         fmt.Sprintf("00000000-0000-4000-8000-%012d", testJTICount.Add(1)),
		"iat":         testBFFNow.Unix(),
		"nbf":         testBFFNow.Unix(),
		"exp":         testBFFNow.Add(30 * time.Second).Unix(),
	}
	if sub != nil {
		claims["sub"] = sub
	}
	return bffToken{
		key:    testBFFKey,
		header: map[string]any{"alg": "RS256", "typ": "JWT", "kid": "bff-1"},
		claims: claims,
	}
}

func (token bffToken) String() string {
	header, _ := json.Marshal(token.header)
	claims, _ := json.Marshal(token.claims)
	signed := b64url.EncodeToString(header) + "." + b64url.EncodeToString(claims)
	digest := sha256.Sum256([]byte(signed))
	signature, err := rsa.SignPKCS1v15(rand.Reader, token.key, crypto.SHA256, digest[:])
	if err != nil {
		panic(err)
	}
	return signed + "." + b64url.EncodeToString(signature)
}

const testBFFBody = `{"title":"希望校車能顯示即時擁擠度","detail":"","category":"transport"}`

func TestSignedServiceRequestKeepsTheSharedTokenActor(t *testing.T) {
	store := &fakeStore{}
	env := newBFFTestEnv(t, store)

	shared := serviceRequest(t, env.handler, http.MethodPost, "/api/wishes", testBFFBody, testServiceToken, testBFFDevice)
	if shared.Code != http.StatusCreated {
		t.Fatalf("shared token create returned %d: %s", shared.Code, shared.Body)
	}
	sharedActor := append([]byte(nil), store.created.ActorHash...)

	token := newBFFToken(http.MethodPost, "/api/wishes", testBFFBody, testBFFDevice)
	signed := serviceRequest(t, env.handler, http.MethodPost, "/api/wishes", testBFFBody, token.String(), "")
	if signed.Code != http.StatusCreated {
		t.Fatalf("signed create returned %d: %s", signed.Code, signed.Body)
	}
	if !bytes.Equal(store.created.ActorHash, sharedActor) {
		t.Fatal("a signed request's sub must map to the same actor as the shared token's X-Wish-Actor")
	}
	if len(signed.Result().Cookies()) != 0 {
		t.Fatal("signed service requests must not receive cookies")
	}
}

func TestSignedServiceRequestsAcrossEndpoints(t *testing.T) {
	store := &fakeStore{}
	env := newBFFTestEnv(t, store)
	for _, test := range []struct {
		name, method, target, body string
		sub                        any
		want                       int
	}{
		{"list without sub", http.MethodGet, "/api/wishes?status=open", "", nil, http.StatusOK},
		{"list with sub", http.MethodGet, "/api/wishes?status=fulfilled", "", testBFFDevice, http.StatusOK},
		{"support", http.MethodPost, "/api/wishes/" + testWishID + "/support", "", testBFFDevice, http.StatusOK},
		{"mine", http.MethodGet, "/api/wishes/mine", "", testBFFDevice, http.StatusOK},
		{"mine without sub", http.MethodGet, "/api/wishes/mine", "", nil, http.StatusBadRequest},
		{"create without sub", http.MethodPost, "/api/wishes", testBFFBody, nil, http.StatusBadRequest},
		{"invalid sub", http.MethodGet, "/api/wishes/mine", "", "has space", http.StatusBadRequest},
	} {
		t.Run(test.name, func(t *testing.T) {
			token := newBFFToken(test.method, test.target, test.body, test.sub)
			recorder := serviceRequest(t, env.handler, test.method, test.target, test.body, token.String(), "")
			if recorder.Code != test.want {
				t.Fatalf("status = %d, want %d: %s", recorder.Code, test.want, recorder.Body)
			}
		})
	}
}

func TestSignedServiceRequestRejectsInvalidTokens(t *testing.T) {
	const target = "/api/wishes"
	for _, test := range []struct {
		name   string
		mutate func(*bffToken)
		method string
		path   string
		body   string
		actor  string
	}{
		{name: "wrong aud", mutate: func(token *bffToken) { token.claims["aud"] = "voip-api" }},
		{name: "two audiences", mutate: func(token *bffToken) { token.claims["aud"] = []string{BFFAudience, "voip-api"} }},
		{name: "wrong iss", mutate: func(token *bffToken) { token.claims["iss"] = "https://app-api.nycu.one" }},
		{name: "wrong azp", mutate: func(token *bffToken) { token.claims["azp"] = "someone-else" }},
		{name: "missing azp", mutate: func(token *bffToken) { delete(token.claims, "azp") }},
		{name: "tampered path", path: "/api/wishes/" + testWishID + "/support"},
		{name: "tampered query", path: target + "?status=open"},
		{name: "tampered body", body: strings.Replace(testBFFBody, "transport", "campus", 1)},
		{name: "tampered method", method: http.MethodPut},
		{name: "unsigned actor header disagrees", actor: "00000000-0000-4000-8000-00000000ffff"},
		{name: "expired", mutate: func(token *bffToken) {
			token.claims["iat"] = testBFFNow.Add(-50 * time.Second).Unix()
			token.claims["nbf"] = testBFFNow.Add(-50 * time.Second).Unix()
			token.claims["exp"] = testBFFNow.Add(-20 * time.Second).Unix()
		}},
		{name: "not yet valid", mutate: func(token *bffToken) {
			token.claims["iat"] = testBFFNow.Add(30 * time.Second).Unix()
			token.claims["nbf"] = testBFFNow.Add(30 * time.Second).Unix()
			token.claims["exp"] = testBFFNow.Add(60 * time.Second).Unix()
		}},
		{name: "lifetime over 60s", mutate: func(token *bffToken) {
			token.claims["exp"] = testBFFNow.Add(61 * time.Second).Unix()
		}},
		{name: "missing jti", mutate: func(token *bffToken) { delete(token.claims, "jti") }},
		{name: "unknown kid", mutate: func(token *bffToken) { token.header["kid"] = "bff-unknown" }},
		{name: "other signing key", mutate: func(token *bffToken) { token.key = testBFFOther }},
		{name: "wrong alg", mutate: func(token *bffToken) { token.header["alg"] = "RS512" }},
	} {
		t.Run(test.name, func(t *testing.T) {
			store := &fakeStore{}
			env := newBFFTestEnv(t, store)
			token := newBFFToken(http.MethodPost, target, testBFFBody, testBFFDevice)
			if test.mutate != nil {
				test.mutate(&token)
			}
			method, path, body := http.MethodPost, target, testBFFBody
			if test.method != "" {
				method = test.method
			}
			if test.path != "" {
				path = test.path
			}
			if test.body != "" {
				body = test.body
			}
			recorder := serviceRequest(t, env.handler, method, path, body, token.String(), test.actor)
			if recorder.Code != http.StatusUnauthorized {
				t.Fatalf("status = %d, want 401: %s", recorder.Code, recorder.Body)
			}
			if store.created.ID != "" {
				t.Fatal("a rejected request must not create a wish")
			}
		})
	}
}

func TestSignedServiceRequestAcceptsAMatchingActorHeaderAndSkew(t *testing.T) {
	env := newBFFTestEnv(t, &fakeStore{})
	token := newBFFToken(http.MethodGet, "/api/wishes/mine", "", testBFFDevice)
	recorder := serviceRequest(t, env.handler, http.MethodGet, "/api/wishes/mine", "", token.String(), testBFFDevice)
	if recorder.Code != http.StatusOK {
		t.Fatalf("matching X-Wish-Actor returned %d: %s", recorder.Code, recorder.Body)
	}
	// A server clock a few seconds behind the BFF's still accepts the token.
	*env.clock = testBFFNow.Add(-5 * time.Second)
	token = newBFFToken(http.MethodGet, "/api/wishes/mine", "", testBFFDevice)
	if recorder := serviceRequest(t, env.handler, http.MethodGet, "/api/wishes/mine", "", token.String(), ""); recorder.Code != http.StatusOK {
		t.Fatalf("small clock skew returned %d: %s", recorder.Code, recorder.Body)
	}
}

func TestSignedServiceRequestRejectsReplayedJTI(t *testing.T) {
	env := newBFFTestEnv(t, &fakeStore{})
	token := newBFFToken(http.MethodGet, "/api/wishes/mine", "", testBFFDevice).String()
	if first := serviceRequest(t, env.handler, http.MethodGet, "/api/wishes/mine", "", token, ""); first.Code != http.StatusOK {
		t.Fatalf("first use returned %d: %s", first.Code, first.Body)
	}
	if replay := serviceRequest(t, env.handler, http.MethodGet, "/api/wishes/mine", "", token, ""); replay.Code != http.StatusUnauthorized {
		t.Fatalf("replay returned %d, want 401", replay.Code)
	}
	// Once the token has expired it is rejected as expired, never accepted again.
	*env.clock = testBFFNow.Add(2 * time.Minute)
	if late := serviceRequest(t, env.handler, http.MethodGet, "/api/wishes/mine", "", token, ""); late.Code != http.StatusUnauthorized {
		t.Fatalf("late replay returned %d, want 401", late.Code)
	}
}

func TestSignedServiceRequestUnknownKidRefetchIsRateLimited(t *testing.T) {
	env := newBFFTestEnv(t, &fakeStore{})
	send := func(kid string) int {
		token := newBFFToken(http.MethodGet, "/api/wishes/mine", "", testBFFDevice)
		token.header["kid"] = kid
		return serviceRequest(t, env.handler, http.MethodGet, "/api/wishes/mine", "", token.String(), "").Code
	}
	if code := send("bff-1"); code != http.StatusOK {
		t.Fatalf("known kid returned %d", code)
	}
	for range 5 {
		if code := send("bff-unknown"); code != http.StatusUnauthorized {
			t.Fatalf("unknown kid returned %d", code)
		}
	}
	if got := env.fetches.Load(); got != 1 {
		t.Fatalf("JWKS fetched %d times within 30s, want 1", got)
	}
	*env.clock = testBFFNow.Add(31 * time.Second)
	send("bff-unknown")
	if got := env.fetches.Load(); got != 2 {
		t.Fatalf("JWKS fetched %d times after 30s, want 2", got)
	}
}

func TestSignedServiceRequestWithoutJWKSIsUnavailable(t *testing.T) {
	handler := serviceHandler(t, &fakeStore{})
	handler.now = func() time.Time { return testBFFNow }
	down := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusBadGateway)
	}))
	defer down.Close()
	handler.bff = newBFFVerifier(testBFFIssuer, &bffKeySet{url: down.URL, client: down.Client()})
	token := newBFFToken(http.MethodGet, "/api/wishes/mine", "", testBFFDevice)
	recorder := serviceRequest(t, handler.Routes(), http.MethodGet, "/api/wishes/mine", "", token.String(), "")
	if recorder.Code != http.StatusServiceUnavailable {
		t.Fatalf("status = %d, want 503", recorder.Code)
	}
	// The shared token is unaffected by a JWKS outage.
	shared := serviceRequest(t, handler.Routes(), http.MethodGet, "/api/wishes/mine", "", testServiceToken, testBFFDevice)
	if shared.Code != http.StatusOK {
		t.Fatalf("shared token returned %d during a JWKS outage", shared.Code)
	}
}

func TestSharedServiceTokenStillWorksWithSignedRequestsEnabled(t *testing.T) {
	store := &fakeStore{}
	env := newBFFTestEnv(t, store)
	for _, token := range []string{testServiceToken, testOtherToken} {
		recorder := serviceRequest(t, env.handler, http.MethodPost, "/api/wishes", testBFFBody, token, "user-a")
		if recorder.Code != http.StatusCreated {
			t.Fatalf("shared token create returned %d: %s", recorder.Code, recorder.Body)
		}
	}
	if recorder := serviceRequest(t, env.handler, http.MethodGet, "/api/wishes/mine", "", testServiceToken, ""); recorder.Code != http.StatusBadRequest {
		t.Fatalf("shared token without actor returned %d, want 400", recorder.Code)
	}
	if env.fetches.Load() != 0 {
		t.Fatal("shared-token requests must not fetch the BFF JWKS")
	}
}

func TestSignedServiceRequestNeverGrantsAdminAccess(t *testing.T) {
	env := newBFFTestEnv(t, &fakeStore{})
	token := newBFFToken(http.MethodGet, "/api/wishes/admin", "", testBFFDevice)
	recorder := serviceRequest(t, env.handler, http.MethodGet, "/api/wishes/admin", "", token.String(), "")
	if recorder.Code != http.StatusUnauthorized {
		t.Fatalf("signed request to admin returned %d, want 401", recorder.Code)
	}
}

func TestSignedServiceRequestsAreRejectedWhenDisabled(t *testing.T) {
	handler := serviceHandler(t, &fakeStore{}).Routes()
	token := newBFFToken(http.MethodGet, "/api/wishes/mine", "", testBFFDevice)
	recorder := serviceRequest(t, handler, http.MethodGet, "/api/wishes/mine", "", token.String(), testBFFDevice)
	if recorder.Code != http.StatusUnauthorized {
		t.Fatalf("status = %d, want 401", recorder.Code)
	}
}

func TestNewBFFVerifierForEnvironment(t *testing.T) {
	for _, environment := range []string{"", "  "} {
		if verifier, err := NewBFFVerifierForEnvironment(environment); verifier != nil || err != nil {
			t.Fatalf("ENVIRONMENT=%q = %v, %v; want signed requests disabled", environment, verifier, err)
		}
	}
	for environment, issuer := range map[string]string{
		"production":   "https://app-api.nycu.one",
		" Production ": "https://app-api.nycu.one",
		"development":  "https://app-api.dev.nycu.one",
		"test":         "https://app-api.dev.nycu.one",
	} {
		verifier, err := NewBFFVerifierForEnvironment(environment)
		if err != nil {
			t.Fatalf("ENVIRONMENT=%q: %v", environment, err)
		}
		if verifier.issuer != issuer || verifier.keys.url != issuer+"/.well-known/jwks.json" {
			t.Fatalf("ENVIRONMENT=%q trusts %q (%q), want %q", environment, verifier.issuer, verifier.keys.url, issuer)
		}
	}
	for _, environment := range []string{"prod", "staging", "dev"} {
		if _, err := NewBFFVerifierForEnvironment(environment); err == nil {
			t.Fatalf("ENVIRONMENT=%q was accepted", environment)
		}
	}
}

func TestParseRSAJWKSSkipsWeakAndForeignKeys(t *testing.T) {
	weak, err := rsa.GenerateKey(rand.Reader, 1024)
	if err != nil {
		t.Fatal(err)
	}
	raw := `{"keys":[` +
		strings.TrimSuffix(strings.TrimPrefix(jwksJSON("weak", &weak.PublicKey), `{"keys":[`), `]}`) + `,` +
		`{"kty":"OKP","crv":"Ed25519","kid":"ed","x":"AAAA"},` +
		strings.TrimSuffix(strings.TrimPrefix(jwksJSON("good", &testBFFKey.PublicKey), `{"keys":[`), `]}`) +
		`]}`
	keys, err := parseRSAJWKS(strings.NewReader(raw))
	if err != nil {
		t.Fatal(err)
	}
	if len(keys) != 1 || keys["good"] == nil {
		t.Fatalf("keys = %v, want only the 2048-bit RSA key", keys)
	}
}
