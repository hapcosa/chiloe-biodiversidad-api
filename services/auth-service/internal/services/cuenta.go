package services

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"auth-service/internal/models"

	"gorm.io/gorm"
)

// ErrPurgaFallida: especies-api no pudo borrar los datos de la persona. La
// cuenta no se borra en ese caso, para que un reintento encuentre todo igual.
var ErrPurgaFallida = errors.New("could not delete user data in especies-api")

// PurgadorDatos borra lo que una persona dejó en los otros servicios.
type PurgadorDatos interface {
	PurgarUsuario(ctx context.Context, userID uint, avatarURL string) error
}

type especiesPurgador struct {
	baseURL string
	client  *http.Client
}

// NewEspeciesPurgador llama a la ruta interna de especies-api, que no pasa por
// el gateway: va directo por la red de Docker (ADR #31).
func NewEspeciesPurgador(baseURL string) PurgadorDatos {
	return newEspeciesPurgador(baseURL, &http.Client{Timeout: 30 * time.Second})
}

func newEspeciesPurgador(baseURL string, client *http.Client) *especiesPurgador {
	return &especiesPurgador{baseURL: strings.TrimRight(baseURL, "/"), client: client}
}

func (p *especiesPurgador) PurgarUsuario(ctx context.Context, userID uint, avatarURL string) error {
	body, err := json.Marshal(map[string]string{"avatar_url": avatarURL})
	if err != nil {
		return err
	}

	url := fmt.Sprintf("%s/internal/usuarios/%d/datos", p.baseURL, userID)
	req, err := http.NewRequestWithContext(ctx, http.MethodDelete, url, bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := p.client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		detalle, _ := io.ReadAll(io.LimitReader(resp.Body, 512))
		return fmt.Errorf("especies-api responded HTTP %d: %s", resp.StatusCode, strings.TrimSpace(string(detalle)))
	}
	return nil
}

// EliminarCuenta borra la cuenta de una persona a pedido suyo. Primero se
// purgan sus datos en especies-api y solo después la fila del usuario: si se
// hiciera al revés y la purga fallara, ya no habría cuenta desde la cual
// reintentar. El borrado es físico (Unscoped): el soft delete de GORM dejaría
// el correo, el nombre y la bio guardados, que es justo lo que se pidió borrar.
func (s *AuthService) EliminarCuenta(ctx context.Context, userID uint) error {
	var user models.User
	if err := s.db.First(&user, userID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return ErrUserNotFound
		}
		return fmt.Errorf("database error: %w", err)
	}

	if s.purgador == nil {
		return fmt.Errorf("%w: purgador no configurado", ErrPurgaFallida)
	}
	if err := s.purgador.PurgarUsuario(ctx, user.ID, user.Avatar); err != nil {
		return fmt.Errorf("%w: %v", ErrPurgaFallida, err)
	}

	return s.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("user_id = ?", user.ID).Delete(&models.RefreshToken{}).Error; err != nil {
			return err
		}
		return tx.Unscoped().Delete(&user).Error
	})
}
