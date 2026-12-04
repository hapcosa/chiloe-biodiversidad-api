package mareas

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Postgres guarda las mareas en el schema `salidas` (migrations/).
type Postgres struct {
	pool *pgxpool.Pool
}

func NewPostgres(pool *pgxpool.Pool) *Postgres {
	return &Postgres{pool: pool}
}

func (p *Postgres) Puertos(ctx context.Context) ([]Puerto, error) {
	filas, err := p.pool.Query(ctx, `SELECT id, nombre, lat, lng FROM salidas.puertos_marea ORDER BY id`)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(filas, func(f pgx.CollectableRow) (Puerto, error) {
		var pu Puerto
		err := f.Scan(&pu.ID, &pu.Nombre, &pu.Lat, &pu.Lng)
		return pu, err
	})
}

func (p *Postgres) Eventos(ctx context.Context, puerto string, desde, hasta time.Time) ([]Evento, error) {
	filas, err := p.pool.Query(ctx, `
		SELECT instante, tipo, altura_m::float8 FROM salidas.mareas_prediccion
		WHERE puerto = $1 AND instante >= $2 AND instante < $3
		ORDER BY instante`, puerto, desde, hasta)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(filas, func(f pgx.CollectableRow) (Evento, error) {
		var e Evento
		err := f.Scan(&e.Instante, &e.Tipo, &e.AlturaM)
		// pgx devuelve la hora en la zona del proceso; la API habla en UTC.
		e.Instante = e.Instante.UTC()
		return e, err
	})
}

func (p *Postgres) VigenteHasta(ctx context.Context, puerto string) (time.Time, error) {
	var ultimo *time.Time
	err := p.pool.QueryRow(ctx,
		`SELECT max(instante) FROM salidas.mareas_prediccion WHERE puerto = $1`, puerto).Scan(&ultimo)
	if err != nil || ultimo == nil {
		return time.Time{}, err
	}
	return *ultimo, nil
}

// Reemplazar carga las mareas de un puerto en una transacción, borrando antes
// las que ya hubiera en el mismo tramo: reimportar una tabla corregida no
// duplica ni deja restos de la versión anterior.
func (p *Postgres) Reemplazar(ctx context.Context, puerto string, eventos []Evento) (int64, error) {
	if len(eventos) == 0 {
		return 0, nil
	}
	tx, err := p.pool.Begin(ctx)
	if err != nil {
		return 0, err
	}
	defer tx.Rollback(ctx) //nolint:errcheck // no-op tras Commit

	var existe bool
	if err := tx.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM salidas.puertos_marea WHERE id = $1)`, puerto).Scan(&existe); err != nil {
		return 0, err
	}
	if !existe {
		return 0, fmt.Errorf("unknown port %q (see salidas.puertos_marea)", puerto)
	}

	if _, err := tx.Exec(ctx,
		`DELETE FROM salidas.mareas_prediccion WHERE puerto = $1 AND instante BETWEEN $2 AND $3`,
		puerto, eventos[0].Instante, eventos[len(eventos)-1].Instante); err != nil {
		return 0, err
	}
	n, err := tx.CopyFrom(ctx, pgx.Identifier{"salidas", "mareas_prediccion"},
		[]string{"puerto", "instante", "tipo", "altura_m"},
		pgx.CopyFromSlice(len(eventos), func(i int) ([]any, error) {
			e := eventos[i]
			return []any{puerto, e.Instante, e.Tipo, e.AlturaM}, nil
		}))
	if err != nil {
		return 0, err
	}
	return n, tx.Commit(ctx)
}
