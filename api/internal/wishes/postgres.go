package wishes

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type PostgresStore struct {
	pool *pgxpool.Pool
}

func NewPostgresStore(pool *pgxpool.Pool) *PostgresStore {
	return &PostgresStore{pool: pool}
}

func (s *PostgresStore) Ping(ctx context.Context) error {
	return s.pool.Ping(ctx)
}

func Migrate(ctx context.Context, pool *pgxpool.Pool) error {
	for index, statement := range MigrationStatements {
		if _, err := pool.Exec(ctx, statement); err != nil {
			return fmt.Errorf("migration statement %d: %w", index+1, err)
		}
	}
	return nil
}

// wishColumns is the shared projection for scanWish; callers append the
// support count and supportedByMe expressions.
const wishColumns = `w.id::text, w.title, w.detail, w.category, w.visibility,
		       w.status, w.reply, w.replied_at, w.fulfilled_at,
		       w.created_at, w.updated_at`

func (s *PostgresStore) List(ctx context.Context, actorHash []byte, status Status, sort Sort, limit, offset int) ([]Wish, int, error) {
	var total int
	if err := s.pool.QueryRow(ctx, `
		SELECT count(*)::int FROM wishes w
		WHERE w.visibility = 'published' AND w.status = $1::text AND w.withdrawn_at IS NULL`,
		status).Scan(&total); err != nil {
		return nil, 0, err
	}
	// Fulfilled wishes are listed by when they were fulfilled; open ones by age.
	// The id tiebreak keeps pages stable when two wishes share a timestamp.
	// Popular order puts the most supported wishes first and falls back to the
	// same recency order for ties.
	rows, err := s.pool.Query(ctx, `
		SELECT `+wishColumns+`, supports.total,
		       EXISTS(SELECT 1 FROM wish_supports s WHERE s.wish_id = w.id AND s.actor_hash = $1)
		FROM wishes w
		CROSS JOIN LATERAL (
			SELECT count(*)::int AS total FROM wish_supports s WHERE s.wish_id = w.id
		) supports
		WHERE w.visibility = 'published' AND w.status = $2::text AND w.withdrawn_at IS NULL
		ORDER BY CASE WHEN $5::boolean THEN supports.total END DESC NULLS LAST,
		         CASE WHEN $2::text = 'fulfilled' THEN w.fulfilled_at END DESC NULLS LAST,
		         w.created_at DESC, w.id DESC
		LIMIT $3 OFFSET $4`, actorHash, status, limit, offset, sort == SortPopular)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()
	items, err := scanWishRows(rows)
	if err != nil {
		return nil, 0, err
	}
	return items, total, nil
}

func (s *PostgresStore) Create(ctx context.Context, input CreateInput) (Wish, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return Wish{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var recent int
	if err := tx.QueryRow(ctx,
		`SELECT count(*) FROM wishes WHERE actor_hash = $1 AND created_at > now() - interval '1 hour'`,
		input.ActorHash,
	).Scan(&recent); err != nil {
		return Wish{}, err
	}
	if recent >= 3 {
		return Wish{}, ErrRateLimited
	}

	var wish Wish
	err = tx.QueryRow(ctx, `
		INSERT INTO wishes (id, title, detail, category, visibility, actor_hash)
		VALUES ($1::uuid, $2, $3, $4, $5, $6)
		RETURNING id::text, title, detail, category, visibility,
		          status, reply, replied_at, fulfilled_at,
		          created_at, updated_at`,
		input.ID, input.Title, input.Detail, input.Category, input.Visibility, input.ActorHash,
	).Scan(
		&wish.ID, &wish.Title, &wish.Detail, &wish.Category, &wish.Visibility,
		&wish.Status, &wish.Reply, &wish.RepliedAt, &wish.FulfilledAt,
		&wish.CreatedAt, &wish.UpdatedAt,
	)
	if err != nil {
		return Wish{}, err
	}
	if _, err := tx.Exec(ctx,
		`INSERT INTO wish_supports (wish_id, actor_hash) VALUES ($1::uuid, $2)`,
		wish.ID, input.ActorHash,
	); err != nil {
		return Wish{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return Wish{}, err
	}
	wish.SupportCount = 1
	wish.SupportedByMe = true
	return wish, nil
}

func (s *PostgresStore) ToggleSupport(ctx context.Context, id string, actorHash []byte) (SupportResult, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return SupportResult{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var visibility Visibility
	if err := tx.QueryRow(ctx, `SELECT visibility FROM wishes WHERE id = $1::uuid AND withdrawn_at IS NULL FOR UPDATE`, id).Scan(&visibility); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return SupportResult{}, ErrNotFound
		}
		return SupportResult{}, err
	}
	if visibility != VisibilityPublished {
		return SupportResult{}, ErrNotFound
	}

	result := SupportResult{}
	command, err := tx.Exec(ctx,
		`DELETE FROM wish_supports WHERE wish_id = $1::uuid AND actor_hash = $2`, id, actorHash,
	)
	if err != nil {
		return SupportResult{}, err
	}
	if command.RowsAffected() == 0 {
		if _, err := tx.Exec(ctx,
			`INSERT INTO wish_supports (wish_id, actor_hash) VALUES ($1::uuid, $2)`, id, actorHash,
		); err != nil {
			return SupportResult{}, err
		}
		result.Supported = true
	}
	if err := tx.QueryRow(ctx,
		`SELECT count(*)::int FROM wish_supports WHERE wish_id = $1::uuid`, id,
	).Scan(&result.SupportCount); err != nil {
		return SupportResult{}, err
	}
	if err := tx.Commit(ctx); err != nil {
		return SupportResult{}, err
	}
	return result, nil
}

func (s *PostgresStore) AdminList(ctx context.Context, visibility Visibility, status Status, limit int) ([]Wish, error) {
	var statusFilter any
	if status != "" {
		statusFilter = status
	}
	rows, err := s.pool.Query(ctx, `
		SELECT `+wishColumns+`,
		       (SELECT count(*) FROM wish_supports s WHERE s.wish_id = w.id)::int,
		       false
		FROM wishes w
		WHERE w.visibility = $1 AND ($2::text IS NULL OR w.status = $2::text) AND w.withdrawn_at IS NULL
		ORDER BY w.created_at DESC
		LIMIT $3`, visibility, statusFilter, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanWishRows(rows)
}

func (s *PostgresStore) AdminUpdate(ctx context.Context, id string, input UpdateInput) (Wish, error) {
	var visibility, status, reply any
	if input.Visibility != nil {
		visibility = *input.Visibility
	}
	if input.Status != nil {
		status = *input.Status
	}
	if input.Reply != nil {
		reply = *input.Reply
	}
	// Right-hand sides see the row's previous values, so fulfilled_at keeps its
	// first timestamp on repeated "fulfilled" updates and replied_at only moves
	// when the reply text actually changes.
	wish, err := scanWish(s.pool.QueryRow(ctx, `
		UPDATE wishes AS w SET
			visibility = COALESCE($2::text, w.visibility),
			status = COALESCE($3::text, w.status),
			fulfilled_at = CASE
				WHEN $3::text IS NULL THEN w.fulfilled_at
				WHEN $3::text = 'fulfilled' THEN COALESCE(w.fulfilled_at, now())
				ELSE NULL
			END,
			reply = COALESCE($4::text, w.reply),
			replied_at = CASE
				WHEN $4::text IS NULL THEN w.replied_at
				WHEN $4::text = '' THEN NULL
				WHEN $4::text = w.reply THEN w.replied_at
				ELSE now()
			END,
			updated_at = now()
		WHERE w.id = $1::uuid AND w.withdrawn_at IS NULL
		RETURNING `+wishColumns+`,
		          (SELECT count(*) FROM wish_supports s WHERE s.wish_id = w.id)::int,
		          false`, id, visibility, status, reply))
	if errors.Is(err, pgx.ErrNoRows) {
		return Wish{}, ErrNotFound
	}
	return wish, err
}

func (s *PostgresStore) ListOwn(ctx context.Context, actorHash []byte, limit int) ([]Wish, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT `+wishColumns+`,
		       (SELECT count(*) FROM wish_supports s WHERE s.wish_id = w.id)::int,
		       EXISTS(SELECT 1 FROM wish_supports s WHERE s.wish_id = w.id AND s.actor_hash = $1)
		FROM wishes w
		WHERE w.actor_hash = $1 AND w.withdrawn_at IS NULL
		ORDER BY w.created_at DESC
		LIMIT $2`, actorHash, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return scanWishRows(rows)
}

func (s *PostgresStore) UpdateOwn(
	ctx context.Context,
	id string,
	actorHash []byte,
	input OwnUpdateInput,
) (Wish, error) {
	var title, detail, category any
	if input.Title != nil {
		title = *input.Title
	}
	if input.Detail != nil {
		detail = *input.Detail
	}
	if input.Category != nil {
		category = *input.Category
	}
	wish, err := scanWish(s.pool.QueryRow(ctx, `
		UPDATE wishes AS w SET
			title = COALESCE($3::text, w.title),
			detail = COALESCE($4::text, w.detail),
			category = COALESCE($5::text, w.category),
			updated_at = now()
		WHERE w.id = $1::uuid AND w.actor_hash = $2 AND w.withdrawn_at IS NULL
		  AND w.visibility = 'pending'
		RETURNING `+wishColumns+`,
		          (SELECT count(*) FROM wish_supports s WHERE s.wish_id = w.id)::int,
		          EXISTS(SELECT 1 FROM wish_supports s WHERE s.wish_id = w.id AND s.actor_hash = $2)`,
		id, actorHash, title, detail, category))
	if errors.Is(err, pgx.ErrNoRows) {
		if _, err := s.ownVisibility(ctx, id, actorHash); err != nil {
			return Wish{}, err
		}
		return Wish{}, ErrNotEditable
	}
	return wish, err
}

func (s *PostgresStore) WithdrawOwn(ctx context.Context, id string, actorHash []byte) (bool, error) {
	var visibility Visibility
	err := s.pool.QueryRow(ctx, `
		UPDATE wishes SET withdrawn_at = now(), updated_at = now()
		WHERE id = $1::uuid AND actor_hash = $2 AND withdrawn_at IS NULL AND status <> 'fulfilled'
		RETURNING visibility`, id, actorHash).Scan(&visibility)
	if errors.Is(err, pgx.ErrNoRows) {
		if _, err := s.ownVisibility(ctx, id, actorHash); err != nil {
			return false, err
		}
		return false, ErrNotWithdrawable
	}
	return visibility == VisibilityPublished, err
}

// ownVisibility returns ErrNotFound unless the actor has this live wish.
func (s *PostgresStore) ownVisibility(ctx context.Context, id string, actorHash []byte) (Visibility, error) {
	var visibility Visibility
	err := s.pool.QueryRow(ctx,
		`SELECT visibility FROM wishes WHERE id = $1::uuid AND actor_hash = $2 AND withdrawn_at IS NULL`,
		id, actorHash).Scan(&visibility)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", ErrNotFound
	}
	return visibility, err
}

type rowScanner interface {
	Scan(dest ...any) error
}

type rowsScanner interface {
	Next() bool
	Scan(dest ...any) error
	Err() error
}

func scanWish(row rowScanner) (Wish, error) {
	var wish Wish
	err := row.Scan(
		&wish.ID, &wish.Title, &wish.Detail, &wish.Category, &wish.Visibility,
		&wish.Status, &wish.Reply, &wish.RepliedAt, &wish.FulfilledAt,
		&wish.CreatedAt, &wish.UpdatedAt, &wish.SupportCount, &wish.SupportedByMe,
	)
	return wish, err
}

func scanWishRows(rows rowsScanner) ([]Wish, error) {
	items := make([]Wish, 0)
	for rows.Next() {
		wish, err := scanWish(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, wish)
	}
	return items, rows.Err()
}
