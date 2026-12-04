package main

import (
	"context"
	"flag"
	"fmt"
	"io"
	"os"
	"sort"
	"time"

	"salidas-service/internal/config"
	"salidas-service/internal/mareas"

	"github.com/jackc/pgx/v5/pgxpool"
)

// importarMareas carga un CSV de mareas (ver mareas.LeerCSV) en Postgres.
//
//	salidas-service importar-mareas [-utc -4] archivo.csv   (o - para stdin)
func importarMareas(args []string) int {
	flags := flag.NewFlagSet("importar-mareas", flag.ContinueOnError)
	horasUTC := flags.Float64("utc", -4, "huso fijo de la tabla en horas (el SHOA usa UTC-4 en Chile continental)")
	soloRevisar := flags.Bool("revisar", false, "lee y valida el archivo sin tocar la base")
	if err := flags.Parse(args); err != nil || flags.NArg() != 1 {
		fmt.Fprintln(os.Stderr, "uso: salidas-service importar-mareas [-utc -4] [-revisar] archivo.csv|-")
		return 2
	}

	var entrada io.Reader = os.Stdin
	if ruta := flags.Arg(0); ruta != "-" {
		archivo, err := os.Open(ruta)
		if err != nil {
			fmt.Fprintln(os.Stderr, err)
			return 1
		}
		defer archivo.Close()
		entrada = archivo
	}

	filas, err := mareas.LeerCSV(entrada, time.Duration(*horasUTC*float64(time.Hour)))
	if err != nil {
		fmt.Fprintln(os.Stderr, "csv:", err)
		return 1
	}
	porPuerto, err := mareas.Clasificar(filas)
	if err != nil {
		fmt.Fprintln(os.Stderr, "csv:", err)
		return 1
	}

	puertos := make([]string, 0, len(porPuerto))
	for p := range porPuerto {
		puertos = append(puertos, p)
	}
	sort.Strings(puertos)

	var repo *mareas.Postgres
	ctx := context.Background()
	if !*soloRevisar {
		pool, err := pgxpool.New(ctx, config.DatabaseURL())
		if err != nil {
			fmt.Fprintln(os.Stderr, "database:", err)
			return 1
		}
		defer pool.Close()
		repo = mareas.NewPostgres(pool)
	}

	for _, p := range puertos {
		eventos := porPuerto[p]
		desde, hasta := eventos[0].Instante, eventos[len(eventos)-1].Instante
		if repo == nil {
			fmt.Printf("%s: %d mareas válidas, %s → %s\n", p, len(eventos), desde.Format(time.RFC3339), hasta.Format(time.RFC3339))
			continue
		}
		n, err := repo.Reemplazar(ctx, p, eventos)
		if err != nil {
			fmt.Fprintf(os.Stderr, "%s: %v\n", p, err)
			return 1
		}
		fmt.Printf("%s: %d mareas cargadas, %s → %s\n", p, n, desde.Format(time.RFC3339), hasta.Format(time.RFC3339))
	}
	return 0
}
