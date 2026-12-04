package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"salidas-service/internal/api"
	"salidas-service/internal/clima"
	"salidas-service/internal/config"
	"salidas-service/internal/mareas"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

func main() {
	if len(os.Args) > 1 && os.Args[1] == "importar-mareas" {
		os.Exit(importarMareas(os.Args[2:]))
	}

	cfg, err := config.Load()
	if err != nil {
		log.Fatal(err)
	}

	// Sin Redis el servicio arranca igual: cada consulta va al proveedor
	// hasta que vuelva (ver Servicio.leer).
	redisClient := redis.NewClient(&redis.Options{Addr: cfg.RedisAddr, Password: cfg.RedisPassword})
	defer redisClient.Close()

	// pgxpool no conecta hasta la primera consulta: si Postgres no está, el
	// clima sigue respondiendo y las mareas dan 503.
	pool, err := pgxpool.New(context.Background(), cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("database config: %v", err)
	}
	defer pool.Close()

	servicioClima := clima.NewServicio(clima.NewMetNorway(cfg.MetUserAgent), clima.NewCacheRedis(redisClient))
	servicioMareas := mareas.NewServicio(mareas.NewPostgres(pool))

	server := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           api.Rutas(servicioClima, servicioMareas),
		ReadHeaderTimeout: 5 * time.Second,
		WriteTimeout:      30 * time.Second,
	}

	go func() {
		log.Printf("salidas-service escuchando en :%s", cfg.Port)
		if err := server.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("server: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	if err := server.Shutdown(ctx); err != nil {
		log.Printf("shutdown: %v", err)
	}
}
