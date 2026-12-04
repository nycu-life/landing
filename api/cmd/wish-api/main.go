package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/nycu-life/landing/api/internal/wishes"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil))
	slog.SetDefault(logger)
	databaseURL := strings.TrimSpace(os.Getenv("DATABASE_URL"))
	if databaseURL == "" {
		logger.Error("DATABASE_URL is required")
		os.Exit(1)
	}

	ctx, cancel := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer cancel()
	pool, err := pgxpool.New(ctx, databaseURL)
	if err != nil {
		logger.Error("configure database", "error", err)
		os.Exit(1)
	}
	defer pool.Close()
	pingCtx, pingCancel := context.WithTimeout(ctx, 10*time.Second)
	if err := pool.Ping(pingCtx); err != nil {
		pingCancel()
		logger.Error("connect database", "error", err)
		os.Exit(1)
	}
	pingCancel()

	if len(os.Args) > 1 && os.Args[1] == "migrate" {
		if err := wishes.Migrate(ctx, pool); err != nil {
			logger.Error("migrate database", "error", err)
			os.Exit(1)
		}
		logger.Info("wish database migration complete")
		return
	}

	adminAuth, err := wishes.NewOIDCAuthenticator(wishes.OIDCConfig{
		Issuer:       os.Getenv("WISH_OIDC_ISSUER"),
		ClientID:     os.Getenv("WISH_OIDC_CLIENT_ID"),
		ClientSecret: os.Getenv("WISH_OIDC_CLIENT_SECRET"),
		RedirectURL:  os.Getenv("WISH_OIDC_REDIRECT_URL"),
	})
	if err != nil {
		logger.Error("configure Wish Pool OIDC", "error", err)
		os.Exit(1)
	}

	serviceClients, err := wishes.ParseServiceClients(os.Getenv("WISH_SERVICE_CLIENTS"))
	if err != nil {
		logger.Error("configure Wish Pool service clients", "error", err)
		os.Exit(1)
	}
	serviceNames := make([]string, 0, len(serviceClients))
	for _, client := range serviceClients {
		serviceNames = append(serviceNames, client.Name)
	}
	logger.Info("wish API service clients configured", "clients", serviceNames)

	bffVerifier, err := wishes.NewBFFVerifierForEnvironment(os.Getenv("ENVIRONMENT"))
	if err != nil {
		logger.Error("configure Wish Pool BFF signed requests", "error", err)
		os.Exit(1)
	}
	if bffVerifier == nil {
		logger.Info("wish API BFF signed requests disabled: ENVIRONMENT is unset")
	} else {
		logger.Info("wish API BFF signed requests enabled", "issuer", bffVerifier.Issuer())
	}

	handler, err := wishes.NewHandler(
		wishes.NewPostgresStore(pool),
		os.Getenv("WISH_COOKIE_SECRET"),
		os.Getenv("WISH_ADMIN_TOKEN"),
		adminAuth,
		logger,
		wishes.WithServiceClients(serviceClients),
		wishes.WithBFFVerifier(bffVerifier),
		wishes.WithCMSSSOSecret(strings.TrimSpace(os.Getenv("WISH_CMS_SSO_SECRET"))),
	)
	if err != nil {
		logger.Error("configure wish API", "error", err)
		os.Exit(1)
	}
	port := strings.TrimSpace(os.Getenv("PORT"))
	if port == "" {
		port = "3001"
	}
	server := &http.Server{
		Addr:              ":" + port,
		Handler:           handler.Routes(),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      10 * time.Second,
		IdleTimeout:       60 * time.Second,
		MaxHeaderBytes:    16 << 10,
	}

	go func() {
		logger.Info("wish API listening", "port", port)
		if err := server.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
			logger.Error("serve wish API", "error", err)
			cancel()
		}
	}()

	<-ctx.Done()
	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer shutdownCancel()
	if err := server.Shutdown(shutdownCtx); err != nil {
		logger.Error("shutdown wish API", "error", err)
	}
}
