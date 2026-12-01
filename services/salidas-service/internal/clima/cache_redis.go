package clima

import (
	"context"
	"errors"
	"time"

	"github.com/redis/go-redis/v9"
)

type CacheRedis struct {
	cliente *redis.Client
}

func NewCacheRedis(cliente *redis.Client) *CacheRedis {
	return &CacheRedis{cliente: cliente}
}

func (c *CacheRedis) Get(ctx context.Context, clave string) ([]byte, error) {
	datos, err := c.cliente.Get(ctx, clave).Bytes()
	if errors.Is(err, redis.Nil) {
		return nil, nil
	}
	return datos, err
}

func (c *CacheRedis) Set(ctx context.Context, clave string, valor []byte, ttl time.Duration) error {
	return c.cliente.Set(ctx, clave, valor, ttl).Err()
}
