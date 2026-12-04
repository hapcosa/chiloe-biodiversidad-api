package config

import (
	"errors"
	"net/url"
	"os"
)

type Config struct {
	Port          string
	RedisAddr     string
	RedisPassword string
	// MetUserAgent identifica la aplicación ante MET Norway, que bloquea las
	// peticiones sin un User-Agent con nombre y forma de contacto.
	MetUserAgent string
	// DatabaseURL apunta al Postgres compartido; las mareas viven en el
	// schema `salidas`.
	DatabaseURL string
}

func Load() (Config, error) {
	cfg := Config{
		Port:          getEnv("API_PORT", "8082"),
		RedisAddr:     getEnv("REDIS_HOST", "localhost") + ":" + getEnv("REDIS_PORT", "6379"),
		RedisPassword: os.Getenv("REDIS_PASSWORD"),
		MetUserAgent:  os.Getenv("MET_USER_AGENT"),
		DatabaseURL:   DatabaseURL(),
	}
	if cfg.MetUserAgent == "" {
		return cfg, errors.New("MET_USER_AGENT is required (app name and contact URL)")
	}
	return cfg, nil
}

func getEnv(clave, porDefecto string) string {
	if v := os.Getenv(clave); v != "" {
		return v
	}
	return porDefecto
}

// DatabaseURL arma la URL con las mismas variables DB_* que especies-api.
func DatabaseURL() string {
	u := url.URL{
		Scheme: "postgres",
		User:   url.UserPassword(getEnv("DB_USER", "postgres"), getEnv("DB_PASSWORD", "postgres")),
		Host:   getEnv("DB_HOST", "localhost") + ":" + getEnv("DB_PORT", "5432"),
		Path:   "/" + getEnv("DB_NAME", "chiloe_flora"),
	}
	q := u.Query()
	q.Set("sslmode", getEnv("DB_SSLMODE", "disable"))
	u.RawQuery = q.Encode()
	return u.String()
}
