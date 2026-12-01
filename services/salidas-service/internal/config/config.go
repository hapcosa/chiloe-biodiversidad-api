package config

import (
	"errors"
	"os"
)

type Config struct {
	Port          string
	RedisAddr     string
	RedisPassword string
	// MetUserAgent identifica la aplicación ante MET Norway, que bloquea las
	// peticiones sin un User-Agent con nombre y forma de contacto.
	MetUserAgent string
}

func Load() (Config, error) {
	cfg := Config{
		Port:          getEnv("API_PORT", "8082"),
		RedisAddr:     getEnv("REDIS_HOST", "localhost") + ":" + getEnv("REDIS_PORT", "6379"),
		RedisPassword: os.Getenv("REDIS_PASSWORD"),
		MetUserAgent:  os.Getenv("MET_USER_AGENT"),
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
