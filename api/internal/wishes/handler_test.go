package wishes

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"net/url"
	"testing"
	"time"
)

type fakeStore struct {
	items         []Wish
	created       CreateInput
	createErr     error
	supportResult SupportResult
	supportActor  []byte
	updated       UpdateInput
	updatedWish   *Wish
	listActor     []byte
	listStatus    Status
	listLimit     int
	listSort      Sort
	listOffset    int
	adminStatus   Status
	ownItems      []Wish
	ownActor      []byte
	ownUpdate     OwnUpdateInput
	ownErr        error
	ownWasPublic  bool
	ownWithdrawn  string
}

func (f *fakeStore) ListOwn(_ context.Context, actorHash []byte, _ int) ([]Wish, error) {
	f.ownActor = actorHash
	return f.ownItems, f.ownErr
}
func (f *fakeStore) UpdateOwn(_ context.Context, id string, actorHash []byte, input OwnUpdateInput) (Wish, error) {
	f.ownActor = actorHash
	f.ownUpdate = input
	if f.ownErr != nil {
		return Wish{}, f.ownErr
	}
	wish := Wish{ID: id, Title: "old title", Category: CategoryLife, Visibility: VisibilityPending, Status: StatusOpen}
	if input.Title != nil {
		wish.Title = *input.Title
	}
	return wish, nil
}
func (f *fakeStore) WithdrawOwn(_ context.Context, id string, actorHash []byte) (bool, error) {
	f.ownActor = actorHash
	if f.ownErr != nil {
		return false, f.ownErr
	}
	f.ownWithdrawn = id
	return f.ownWasPublic, nil
}

type fakeAdminAuthenticator struct {
	state       string
	nonce       string
	verifier    string
	code        string
	identity    AdminIdentity
	exchangeErr error
}

func (f *fakeAdminAuthenticator) AuthorizationURL(
	_ context.Context,
	state, nonce, verifier string,
) (string, error) {
	f.state = state
	f.nonce = nonce
	f.verifier = verifier
	return "https://auth.nycu.one/application/o/authorize/?state=" + url.QueryEscape(state), nil
}

func (f *fakeAdminAuthenticator) Exchange(
	_ context.Context,
	code, verifier, nonce string,
) (AdminIdentity, error) {
	f.code = code
	if verifier != f.verifier || nonce != f.nonce {
		return AdminIdentity{}, errors.New("OAuth callback did not preserve PKCE verifier and nonce")
	}
	return f.identity, f.exchangeErr
}

func (f *fakeStore) Ping(context.Context) error { return nil }
func (f *fakeStore) List(_ context.Context, actorHash []byte, status Status, sort Sort, limit, offset int) ([]Wish, int, error) {
	f.listSort = sort
	f.listActor = actorHash
	f.listStatus = status
	f.listLimit = limit
	f.listOffset = offset
	return f.items, len(f.items), nil
}
func (f *fakeStore) Create(_ context.Context, input CreateInput) (Wish, error) {
	f.created = input
	if f.createErr != nil {
		return Wish{}, f.createErr
	}
	return Wish{
		ID:            input.ID,
		Title:         input.Title,
		Detail:        input.Detail,
		Category:      input.Category,
		Visibility:    input.Visibility,
		SupportCount:  1,
		SupportedByMe: true,
		CreatedAt:     time.Unix(1_700_000_000, 0).UTC(),
	}, nil
}
func (f *fakeStore) ToggleSupport(_ context.Context, _ string, actorHash []byte) (SupportResult, error) {
	f.supportActor = actorHash
	return f.supportResult, nil
}
func (f *fakeStore) AdminList(_ context.Context, _ Visibility, status Status, _ int) ([]Wish, error) {
	f.adminStatus = status
	return f.items, nil
}
func (f *fakeStore) AdminUpdate(_ context.Context, _ string, input UpdateInput) (Wish, error) {
	f.updated = input
	if f.updatedWish != nil {
		return *f.updatedWish, nil
	}
	wish := Wish{ID: "00000000-0000-4000-8000-000000000001", Visibility: VisibilityPublished, Status: StatusOpen}
	if input.Visibility != nil {
		wish.Visibility = *input.Visibility
	}
	return wish, nil
}

func testHandler(t *testing.T, store *fakeStore) http.Handler {
	t.Helper()
	return testHandlerWithAuth(t, store, nil)
}

func testHandlerWithAuth(t *testing.T, store *fakeStore, auth AdminAuthenticator) http.Handler {
	t.Helper()
	handler, err := NewHandler(
		store,
		"0123456789abcdef0123456789abcdef",
		"admin-token-for-tests",
		auth,
		slog.New(slog.NewTextHandler(io.Discard, nil)),
	)
	if err != nil {
		t.Fatal(err)
	}
	handler.now = func() time.Time { return time.Unix(1_700_000_000, 0).UTC() }
	return handler.Routes()
}

func responseCookie(t *testing.T, recorder *httptest.ResponseRecorder, name string) *http.Cookie {
	t.Helper()
	for _, cookie := range recorder.Result().Cookies() {
		if cookie.Name == name {
			return cookie
		}
	}
	t.Fatalf("response did not set %s cookie", name)
	return nil
}

func requestJSON(t *testing.T, handler http.Handler, method, target, body string) *httptest.ResponseRecorder {
	t.Helper()
	request := httptest.NewRequest(method, target, bytes.NewBufferString(body))
	request.Host = "nycu.life"
	request.Header.Set("Origin", "https://nycu.life")
	request.Header.Set("Content-Type", "application/json")
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, request)
	return recorder
}

func TestCreateHoldsNormalizedWishForReviewAndSetsAnonymousCookie(t *testing.T) {
	store := &fakeStore{}
	recorder := requestJSON(t, testHandler(t, store), http.MethodPost, "/api/wishes", `{
		"title":"  想知道   健身房人流  ",
		"detail":" 出發前  想先確認 ",
		"category":"life"
	}`)
	if recorder.Code != http.StatusCreated {
		t.Fatalf("create returned %d: %s", recorder.Code, recorder.Body.String())
	}
	if store.created.Title != "想知道 健身房人流" || store.created.Detail != "出發前 想先確認" {
		t.Fatalf("text was not normalized: %#v", store.created)
	}
	if store.created.Visibility != VisibilityPending || len(store.created.ActorHash) != sha256Size {
		t.Fatalf("unexpected create metadata: %#v", store.created)
	}
	response := recorder.Result()
	defer response.Body.Close()
	cookies := response.Cookies()
	if len(cookies) != 1 || cookies[0].Name != deviceCookieName || !cookies[0].HttpOnly {
		t.Fatalf("missing secure device cookie: %#v", cookies)
	}
	var payload struct {
		Meta struct {
			Pending bool `json:"pending"`
		} `json:"meta"`
	}
	if err := json.NewDecoder(response.Body).Decode(&payload); err != nil {
		t.Fatal(err)
	}
	if !payload.Meta.Pending {
		t.Fatal("every new wish should wait for review before it is published")
	}
}

const sha256Size = 32

func TestCreateNeverPublishesWithoutReview(t *testing.T) {
	store := &fakeStore{}
	handler, err := NewHandler(
		store,
		"0123456789abcdef0123456789abcdef",
		"admin-token-for-tests",
		nil,
		slog.New(slog.NewTextHandler(io.Discard, nil)),
	)
	if err != nil {
		t.Fatal(err)
	}
	updates, unsubscribe := handler.changes.subscribe()
	defer unsubscribe()

	for _, body := range []string{
		`{"title":"希望可以顯示校車即時位置","detail":"","category":"transport"}`,
		`{"title":"請聯絡 0912345678 一起做專案","detail":"","category":"other"}`,
	} {
		recorder := requestJSON(t, handler.Routes(), http.MethodPost, "/api/wishes", body)
		if recorder.Code != http.StatusCreated {
			t.Fatalf("create returned %d: %s", recorder.Code, recorder.Body.String())
		}
		if store.created.Visibility != VisibilityPending {
			t.Fatalf("wish %q should be pending, got %q", body, store.created.Visibility)
		}
	}
	select {
	case <-updates:
		t.Fatal("a pending wish must not trigger a public list refresh")
	default:
	}
}

func TestCreateRejectsCrossOriginAndRateLimit(t *testing.T) {
	store := &fakeStore{}
	handler := testHandler(t, store)
	request := httptest.NewRequest(http.MethodPost, "/api/wishes", bytes.NewBufferString(`{"title":"想要更多插座","category":"space"}`))
	request.Host = "nycu.life"
	request.Header.Set("Origin", "https://attacker.example")
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, request)
	if recorder.Code != http.StatusForbidden {
		t.Fatalf("cross-origin create returned %d", recorder.Code)
	}

	store.createErr = ErrRateLimited
	recorder = requestJSON(t, handler, http.MethodPost, "/api/wishes", `{"title":"想要更多插座","category":"space"}`)
	if recorder.Code != http.StatusTooManyRequests || recorder.Header().Get("Retry-After") != "3600" {
		t.Fatalf("rate limit returned %d with headers %#v", recorder.Code, recorder.Header())
	}
}

func TestSameOriginAcceptsTheProxyForwardedHost(t *testing.T) {
	request := httptest.NewRequest(http.MethodPost, "/api/wishes", nil)
	request.Host = "127.0.0.1:3001"
	request.Header.Set("Origin", "http://100.71.224.62:5174")
	request.Header.Set("X-Forwarded-Host", "100.71.224.62:5174")
	if !sameOrigin(request) {
		t.Fatal("the browser-facing host should remain same-origin behind a trusted proxy")
	}
}

func TestSupportAndAdminUpdate(t *testing.T) {
	store := &fakeStore{supportResult: SupportResult{Supported: true, SupportCount: 8}}
	handler := testHandler(t, store)
	id := "00000000-0000-4000-8000-000000000001"

	recorder := requestJSON(t, handler, http.MethodPost, "/api/wishes/"+id+"/support", "")
	if recorder.Code != http.StatusOK || !bytes.Contains(recorder.Body.Bytes(), []byte(`"supportCount":8`)) {
		t.Fatalf("support returned %d: %s", recorder.Code, recorder.Body.String())
	}
	recorder = requestJSON(t, handler, http.MethodPatch, "/api/wishes/admin/"+id, `{"visibility":"published"}`)
	if recorder.Code != http.StatusUnauthorized {
		t.Fatalf("unauthorized admin update returned %d", recorder.Code)
	}
	request := httptest.NewRequest(http.MethodPatch, "/api/wishes/admin/"+id, bytes.NewBufferString(`{"visibility":"published"}`))
	request.Header.Set("Authorization", "Bearer admin-token-for-tests")
	recorder = httptest.NewRecorder()
	handler.ServeHTTP(recorder, request)
	if recorder.Code != http.StatusOK || store.updated.Visibility == nil || *store.updated.Visibility != VisibilityPublished {
		t.Fatalf("admin update returned %d: %s", recorder.Code, recorder.Body.String())
	}
}

func TestAdminOIDCSessionFlowAndSameOriginProtection(t *testing.T) {
	store := &fakeStore{items: []Wish{{
		ID:         "00000000-0000-4000-8000-000000000001",
		Title:      "希望圖書館座位更好找",
		Visibility: VisibilityPending,
	}}}
	auth := &fakeAdminAuthenticator{identity: AdminIdentity{
		Subject: "authentik-user-id",
		Name:    "管理員",
		Method:  "oidc",
	}}
	handler := testHandlerWithAuth(t, store, auth)

	loginRequest := httptest.NewRequest(http.MethodGet, "/api/wishes/auth/login", nil)
	loginRequest.Host = "nycu.life"
	loginRequest.Header.Set("X-Forwarded-Proto", "https")
	login := httptest.NewRecorder()
	handler.ServeHTTP(login, loginRequest)
	if login.Code != http.StatusFound || auth.state == "" || auth.nonce == "" || auth.verifier == "" {
		t.Fatalf("login returned %d with redirect %q", login.Code, login.Header().Get("Location"))
	}
	stateCookie := responseCookie(t, login, oauthStateCookie)
	if !stateCookie.HttpOnly || !stateCookie.Secure || stateCookie.SameSite != http.SameSiteLaxMode {
		t.Fatalf("OAuth state cookie is not hardened: %#v", stateCookie)
	}

	callbackRequest := httptest.NewRequest(
		http.MethodGet,
		"/api/wishes/auth/callback?state="+url.QueryEscape(auth.state)+"&code=authorization-code",
		nil,
	)
	callbackRequest.Host = "nycu.life"
	callbackRequest.Header.Set("X-Forwarded-Proto", "https")
	callbackRequest.Header.Set("Referer", "https://auth.nycu.one/")
	callbackRequest.AddCookie(stateCookie)
	callback := httptest.NewRecorder()
	handler.ServeHTTP(callback, callbackRequest)
	if callback.Code != http.StatusOK || !bytes.Contains(callback.Body.Bytes(), []byte(adminReturnPath)) {
		t.Fatalf("callback returned %d with body %q", callback.Code, callback.Body.String())
	}
	if auth.code != "authorization-code" {
		t.Fatalf("callback exchanged code %q", auth.code)
	}
	if callback.Header().Get("Referrer-Policy") != "no-referrer" {
		t.Fatal("callback must clear the IdP referrer before redirecting to Ghost")
	}
	sessionCookie := responseCookie(t, callback, adminSessionCookie)
	if !sessionCookie.HttpOnly || !sessionCookie.Secure || sessionCookie.SameSite != http.SameSiteLaxMode {
		t.Fatalf("admin session cookie is not hardened: %#v", sessionCookie)
	}

	meRequest := httptest.NewRequest(http.MethodGet, "/api/wishes/auth/me", nil)
	meRequest.AddCookie(sessionCookie)
	me := httptest.NewRecorder()
	handler.ServeHTTP(me, meRequest)
	if me.Code != http.StatusOK ||
		!bytes.Contains(me.Body.Bytes(), []byte(`"authenticated":true`)) ||
		!bytes.Contains(me.Body.Bytes(), []byte(`"subject":"authentik-user-id"`)) {
		t.Fatalf("session lookup returned %d: %s", me.Code, me.Body.String())
	}

	listRequest := httptest.NewRequest(http.MethodGet, "/api/wishes/admin?visibility=pending", nil)
	listRequest.AddCookie(sessionCookie)
	list := httptest.NewRecorder()
	handler.ServeHTTP(list, listRequest)
	if list.Code != http.StatusOK || !bytes.Contains(list.Body.Bytes(), []byte("圖書館")) {
		t.Fatalf("session admin list returned %d: %s", list.Code, list.Body.String())
	}

	id := "00000000-0000-4000-8000-000000000001"
	attack := httptest.NewRequest(
		http.MethodPatch,
		"/api/wishes/admin/"+id,
		bytes.NewBufferString(`{"visibility":"published"}`),
	)
	attack.Host = "nycu.life"
	attack.Header.Set("Origin", "https://attacker.example")
	attack.Header.Set("Content-Type", "application/json")
	attack.AddCookie(sessionCookie)
	attackResponse := httptest.NewRecorder()
	handler.ServeHTTP(attackResponse, attack)
	if attackResponse.Code != http.StatusForbidden {
		t.Fatalf("cross-origin session update returned %d", attackResponse.Code)
	}

	update := httptest.NewRequest(
		http.MethodPatch,
		"/api/wishes/admin/"+id,
		bytes.NewBufferString(`{"visibility":"published"}`),
	)
	update.Host = "nycu.life"
	update.Header.Set("Origin", "https://nycu.life")
	update.Header.Set("Content-Type", "application/json")
	update.AddCookie(sessionCookie)
	updated := httptest.NewRecorder()
	handler.ServeHTTP(updated, update)
	if updated.Code != http.StatusOK || store.updated.Visibility == nil || *store.updated.Visibility != VisibilityPublished {
		t.Fatalf("same-origin session update returned %d: %s", updated.Code, updated.Body.String())
	}

	logout := httptest.NewRequest(http.MethodPost, "/api/wishes/auth/logout", nil)
	logout.Host = "nycu.life"
	logout.Header.Set("Origin", "https://nycu.life")
	logout.AddCookie(sessionCookie)
	loggedOut := httptest.NewRecorder()
	handler.ServeHTTP(loggedOut, logout)
	if loggedOut.Code != http.StatusOK || responseCookie(t, loggedOut, adminSessionCookie).MaxAge != -1 {
		t.Fatalf("logout returned %d: %s", loggedOut.Code, loggedOut.Body.String())
	}
}

func TestAdminOIDCRejectsInvalidStateAndExchangeFailure(t *testing.T) {
	auth := &fakeAdminAuthenticator{exchangeErr: errors.New("provider unavailable")}
	handler := testHandlerWithAuth(t, &fakeStore{}, auth)

	loginRequest := httptest.NewRequest(http.MethodGet, "/api/wishes/auth/login", nil)
	login := httptest.NewRecorder()
	handler.ServeHTTP(login, loginRequest)
	stateCookie := responseCookie(t, login, oauthStateCookie)

	invalidRequest := httptest.NewRequest(
		http.MethodGet,
		"/api/wishes/auth/callback?state=wrong&code=authorization-code",
		nil,
	)
	invalidRequest.AddCookie(stateCookie)
	invalid := httptest.NewRecorder()
	handler.ServeHTTP(invalid, invalidRequest)
	if invalid.Code != http.StatusFound || invalid.Header().Get("Location") != adminReturnPath+"?auth=invalid_callback" {
		t.Fatalf("invalid state returned %d with redirect %q", invalid.Code, invalid.Header().Get("Location"))
	}
	if auth.code != "" {
		t.Fatal("invalid state must not exchange an authorization code")
	}

	login = httptest.NewRecorder()
	handler.ServeHTTP(login, httptest.NewRequest(http.MethodGet, "/api/wishes/auth/login", nil))
	stateCookie = responseCookie(t, login, oauthStateCookie)
	deniedRequest := httptest.NewRequest(
		http.MethodGet,
		"/api/wishes/auth/callback?state="+url.QueryEscape(auth.state)+"&code=authorization-code",
		nil,
	)
	deniedRequest.AddCookie(stateCookie)
	denied := httptest.NewRecorder()
	handler.ServeHTTP(denied, deniedRequest)
	if denied.Code != http.StatusFound || denied.Header().Get("Location") != adminReturnPath+"?auth=invalid_callback" {
		t.Fatalf("exchange failure returned %d with redirect %q", denied.Code, denied.Header().Get("Location"))
	}
	for _, cookie := range denied.Result().Cookies() {
		if cookie.Name == adminSessionCookie && cookie.MaxAge >= 0 {
			t.Fatal("failed exchange must not receive an admin session")
		}
	}
}

func TestEventsPushAdminApprovedWishChanges(t *testing.T) {
	store := &fakeStore{}
	server := httptest.NewServer(testHandler(t, store))
	defer server.Close()

	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, server.URL+"/api/wishes/events", nil)
	if err != nil {
		t.Fatal(err)
	}
	response, err := http.DefaultClient.Do(request)
	if err != nil {
		t.Fatal(err)
	}
	defer response.Body.Close()
	if response.Header.Get("Content-Type") != "text/event-stream; charset=utf-8" {
		t.Fatalf("unexpected event content type: %q", response.Header.Get("Content-Type"))
	}
	scanner := bufio.NewScanner(response.Body)
	if !scanner.Scan() || scanner.Text() != "event: ready" {
		t.Fatalf("missing ready event: %q", scanner.Text())
	}

	approve, err := http.NewRequestWithContext(
		ctx,
		http.MethodPatch,
		server.URL+"/api/wishes/admin/00000000-0000-4000-8000-000000000001",
		bytes.NewBufferString(`{"visibility":"published"}`),
	)
	if err != nil {
		t.Fatal(err)
	}
	approve.Header.Set("Content-Type", "application/json")
	approve.Header.Set("Authorization", "Bearer admin-token-for-tests")
	approved, err := http.DefaultClient.Do(approve)
	if err != nil {
		t.Fatal(err)
	}
	defer approved.Body.Close()
	if approved.StatusCode != http.StatusOK {
		t.Fatalf("admin approval returned %d", approved.StatusCode)
	}

	foundChange := false
	for scanner.Scan() {
		if scanner.Text() == "event: wishes" {
			foundChange = true
			break
		}
	}
	if !foundChange {
		t.Fatalf("missing wish change event: %v", scanner.Err())
	}
}

func TestValidation(t *testing.T) {
	if err := validateCreate(CreateInput{Title: "太短", Category: CategoryLife}); err == nil {
		t.Fatal("short title should fail validation")
	}
	if err := validateCreate(CreateInput{Title: "想要更多插座", Category: "invalid"}); err == nil {
		t.Fatal("invalid category should fail validation")
	}
	if !errors.Is(ErrNotFound, ErrNotFound) {
		t.Fatal("sentinel errors should be comparable")
	}
}

func TestCMSGateUsesTheAdminSignIn(t *testing.T) {
	auth := &fakeAdminAuthenticator{identity: AdminIdentity{Subject: "editor", Name: "編輯", Method: "oidc"}}
	handler := testHandlerWithAuth(t, &fakeStore{}, auth)

	gate := func(cookie *http.Cookie, method string) *httptest.ResponseRecorder {
		request := httptest.NewRequest(http.MethodGet, "/api/wishes/auth/gate", nil)
		request.Header.Set("X-Forwarded-Method", method)
		request.Header.Set("X-Forwarded-Uri", "/cms/ghost/#/dashboard")
		if cookie != nil {
			request.AddCookie(cookie)
		}
		recorder := httptest.NewRecorder()
		handler.ServeHTTP(recorder, request)
		return recorder
	}

	signedOut := gate(nil, http.MethodGet)
	if signedOut.Code != http.StatusFound ||
		signedOut.Header().Get("Location") != "/api/wishes/auth/login?return=%2Fcms%2Fghost%2F" {
		t.Fatalf("signed-out navigation returned %d → %q", signedOut.Code, signedOut.Header().Get("Location"))
	}
	if api := gate(nil, http.MethodPost); api.Code != http.StatusUnauthorized {
		t.Fatalf("signed-out API call returned %d", api.Code)
	}

	loginRequest := httptest.NewRequest(http.MethodGet, "/api/wishes/auth/login?return=%2Fcms%2Fghost%2F", nil)
	login := httptest.NewRecorder()
	handler.ServeHTTP(login, loginRequest)
	callbackRequest := httptest.NewRequest(
		http.MethodGet,
		"/api/wishes/auth/callback?state="+url.QueryEscape(auth.state)+"&code=c",
		nil,
	)
	callbackRequest.AddCookie(responseCookie(t, login, oauthStateCookie))
	callback := httptest.NewRecorder()
	handler.ServeHTTP(callback, callbackRequest)
	if callback.Code != http.StatusOK || !bytes.Contains(callback.Body.Bytes(), []byte("/cms/ghost/")) {
		t.Fatalf("callback returned %d with body %q", callback.Code, callback.Body.String())
	}
	cms := responseCookie(t, callback, cmsSessionCookie)
	if cms.Path != cmsPath || !cms.HttpOnly || cms.SameSite != http.SameSiteLaxMode {
		t.Fatalf("CMS cookie is not scoped/hardened: %#v", cms)
	}
	if allowed := gate(cms, http.MethodPost); allowed.Code != http.StatusNoContent {
		t.Fatalf("signed-in gate returned %d", allowed.Code)
	}
	// The API-scoped cookie is never sent to /cms/, and a forged value is rejected.
	if forged := gate(&http.Cookie{Name: cmsSessionCookie, Value: "e30.bad"}, http.MethodGet); forged.Code != http.StatusFound {
		t.Fatalf("forged cookie returned %d", forged.Code)
	}
}

func TestNativeGhostCookieLifecycle(t *testing.T) {
	auth := &fakeAdminAuthenticator{identity: AdminIdentity{Subject: "editor", Email: "editor@example.org", Method: "oidc"}}
	handler := testHandlerWithAuth(t, &fakeStore{}, auth)
	login := httptest.NewRecorder()
	handler.ServeHTTP(login, httptest.NewRequest(http.MethodGet, "https://nycu.life/api/wishes/auth/login?return=%2Fghost%2F", nil))
	callbackRequest := httptest.NewRequest(http.MethodGet, "https://nycu.life/api/wishes/auth/callback?state="+url.QueryEscape(auth.state)+"&code=c", nil)
	callbackRequest.AddCookie(responseCookie(t, login, oauthStateCookie))
	callback := httptest.NewRecorder()
	handler.ServeHTTP(callback, callbackRequest)
	if callback.Code != http.StatusOK || !bytes.Contains(callback.Body.Bytes(), []byte("/ghost/")) {
		t.Fatalf("native callback returned %d with body %q", callback.Code, callback.Body.String())
	}
	var native *http.Cookie
	for _, cookie := range callback.Result().Cookies() {
		if cookie.Name == cmsSessionCookie && cookie.Path == ghostPath {
			native = cookie
		}
	}
	if native == nil || !native.Secure || !native.HttpOnly || native.SameSite != http.SameSiteLaxMode || native.MaxAge <= 0 {
		t.Fatal("native Ghost session was not scoped and hardened")
	}
	gate := httptest.NewRequest(http.MethodGet, "https://nycu.life/api/wishes/auth/gate", nil)
	gate.Header.Set("X-Forwarded-Method", http.MethodPost)
	gate.Header.Set("X-Forwarded-Uri", "/ghost/api/admin/posts/")
	gate.AddCookie(native)
	allowed := httptest.NewRecorder()
	handler.ServeHTTP(allowed, gate)
	if allowed.Code != http.StatusNoContent {
		t.Fatalf("native Ghost gate returned %d", allowed.Code)
	}
	logout := httptest.NewRecorder()
	handler.ServeHTTP(logout, httptest.NewRequest(http.MethodPost, "https://nycu.life/api/wishes/auth/logout", nil))
	cleared := map[string]bool{}
	for _, cookie := range logout.Result().Cookies() {
		if cookie.Name == cmsSessionCookie && cookie.MaxAge < 0 {
			cleared[cookie.Path] = true
		}
	}
	if !cleared[cmsPath] || !cleared[ghostPath] {
		t.Fatal("logout did not clear both legacy and native Ghost gate sessions")
	}
}

type originAuthenticator struct{ *fakeAdminAuthenticator }

func (originAuthenticator) PublicOrigin() string { return "https://nycu.life" }

func TestCMSGateRedirectsToThePublicOrigin(t *testing.T) {
	auth := originAuthenticator{&fakeAdminAuthenticator{}}
	handler := testHandlerWithAuth(t, &fakeStore{}, auth)
	request := httptest.NewRequest(http.MethodGet, "http://landing-wish-api:3001/api/wishes/auth/gate", nil)
	request.Header.Set("X-Forwarded-Method", http.MethodGet)
	request.Header.Set("X-Forwarded-Uri", "/cms/ghost/")
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, request)
	want := "https://nycu.life/api/wishes/auth/login?return=%2Fcms%2Fghost%2F"
	if recorder.Code != http.StatusFound || recorder.Header().Get("Location") != want {
		t.Fatalf("gate returned %d → %q, want %q", recorder.Code, recorder.Header().Get("Location"), want)
	}
}

func TestOIDCPublicOrigin(t *testing.T) {
	auth := &OIDCAuthenticator{config: OIDCConfig{RedirectURL: "https://nycu.life/api/wishes/auth/callback"}}
	if got := auth.PublicOrigin(); got != "https://nycu.life" {
		t.Fatalf("PublicOrigin = %q", got)
	}
}

func TestSafeReturnPath(t *testing.T) {
	for raw, want := range map[string]string{
		"/cms/ghost/":           "/cms/ghost/",
		"/cms":                  "/cms",
		"/cms/ghost/?a=1":       "/cms/ghost/?a=1",
		"/ghost/":               "/ghost/",
		"/ghost/?a=1":           "/ghost/?a=1",
		"/ghostly/":             "",
		"/ghost/../wishpool/":   "",
		"/ghost/%2e%2e/api/":    "",
		"/cmsx/":                "",
		"/wishpool/admin/":      "",
		"//evil.example/cms/":   "",
		"https://evil.example/": "",
		"/cms/../wishpool/":     "",
		"/cms/%2e%2e/wishpool/": "",
		"/cms/\\evil":           "",
		"":                      "",
	} {
		if got := safeReturnPath(raw); got != want {
			t.Errorf("safeReturnPath(%q) = %q, want %q", raw, got, want)
		}
	}
}

// cmsSSOVector is shared with docker/ghost/adapters/sso/NycuOneSSO/index.test.mjs,
// which must verify it: the Go signer and the JS verifier agree on the format.
const cmsSSOVector = "v1.eyJzdWIiOiJlZGl0b3IiLCJuYW1lIjoi57eo6LyvIiwiZW1haWwiOiJlZGl0b3JAbnljdS5vbmUiLCJpYXQiOjE3MDAwMDAwMDAsImV4cCI6MTcwMDAwMDEyMH0.o2-7pSoemQhfBqsI4RVBM3PZcqhUBs9Fi29cNDSEN5E"

func TestCMSGateVouchesForSignedInAdminsToGhost(t *testing.T) {
	now := time.Unix(1_700_000_000, 0).UTC()
	newGate := func(options ...HandlerOption) (*Handler, http.Handler) {
		handler, err := NewHandler(&fakeStore{}, "0123456789abcdef0123456789abcdef", "admin-token-for-tests",
			&fakeAdminAuthenticator{}, slog.New(slog.NewTextHandler(io.Discard, nil)), options...)
		if err != nil {
			t.Fatal(err)
		}
		handler.now = func() time.Time { return now }
		return handler, handler.Routes()
	}
	handler, routes := newGate(WithCMSSSOSecret("cms-sso-secret-for-tests"))
	cookie, err := handler.encodeSignedCookie("admin-session",
		adminSession{Subject: "editor", Name: "編輯", Email: "editor@nycu.one", Expires: now.Add(time.Hour).Unix()})
	if err != nil {
		t.Fatal(err)
	}
	gate := func(routes http.Handler, withCookie bool) *httptest.ResponseRecorder {
		request := httptest.NewRequest(http.MethodGet, "/api/wishes/auth/gate", nil)
		request.Header.Set("X-Forwarded-Method", http.MethodGet)
		request.Header.Set("X-Forwarded-Uri", "/cms/ghost/")
		if withCookie {
			request.AddCookie(&http.Cookie{Name: cmsSessionCookie, Value: cookie})
		}
		recorder := httptest.NewRecorder()
		routes.ServeHTTP(recorder, request)
		return recorder
	}

	allowed := gate(routes, true)
	if allowed.Code != http.StatusNoContent || allowed.Header().Get(cmsIdentityHeader) != cmsSSOVector {
		t.Fatalf("signed-in gate returned %d with identity %q", allowed.Code, allowed.Header().Get(cmsIdentityHeader))
	}
	if signedOut := gate(routes, false); signedOut.Header().Get(cmsIdentityHeader) != "" {
		t.Fatal("a signed-out request must not carry an identity")
	}
	_, withoutSecret := newGate()
	if plain := gate(withoutSecret, true); plain.Code != http.StatusNoContent || plain.Header().Get(cmsIdentityHeader) != "" {
		t.Fatalf("without a secret the gate returned %d with identity %q", plain.Code, plain.Header().Get(cmsIdentityHeader))
	}
}

func TestPublicListPagesThroughOlderWishes(t *testing.T) {
	store := &fakeStore{items: []Wish{{ID: "wish-1", Title: "希望校車可以看到即時位置", Category: CategoryTransport}}}
	handler := testHandler(t, store)

	recorder := requestJSON(t, handler, http.MethodGet, "/api/wishes", "")
	if recorder.Code != http.StatusOK || store.listLimit != publicListLimit || store.listOffset != 0 {
		t.Fatalf("default page returned %d with limit %d offset %d", recorder.Code, store.listLimit, store.listOffset)
	}
	var payload struct {
		Data []Wish `json:"data"`
		Meta struct {
			Total  int `json:"total"`
			Limit  int `json:"limit"`
			Offset int `json:"offset"`
		} `json:"meta"`
	}
	if err := json.Unmarshal(recorder.Body.Bytes(), &payload); err != nil {
		t.Fatal(err)
	}
	if len(payload.Data) != 1 || payload.Meta.Total != 1 || payload.Meta.Limit != publicListLimit || payload.Meta.Offset != 0 {
		t.Fatalf("unexpected page: %s", recorder.Body.String())
	}

	recorder = requestJSON(t, handler, http.MethodGet, "/api/wishes?limit=100&offset=48", "")
	if recorder.Code != http.StatusOK || store.listLimit != 100 || store.listOffset != 48 {
		t.Fatalf("older page returned %d with limit %d offset %d", recorder.Code, store.listLimit, store.listOffset)
	}

	if store.listSort != SortNewest {
		t.Fatalf("default sort was %q", store.listSort)
	}
	recorder = requestJSON(t, handler, http.MethodGet, "/api/wishes?sort=popular", "")
	if recorder.Code != http.StatusOK || store.listSort != SortPopular {
		t.Fatalf("popular list returned %d with sort %q", recorder.Code, store.listSort)
	}

	for _, query := range []string{"sort=oldest", "limit=0", "limit=101", "limit=abc", "offset=-1", "offset=abc", "offset=100001"} {
		if recorder := requestJSON(t, handler, http.MethodGet, "/api/wishes?"+query, ""); recorder.Code != http.StatusBadRequest {
			t.Errorf("%s returned %d, want 400", query, recorder.Code)
		}
	}
}
