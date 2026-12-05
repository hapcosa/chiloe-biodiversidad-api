package services

import (
	"errors"
	"fmt"
	"strconv"
	"strings"

	"auth-service/internal/models"
)

// nombresPublicosMaximo acota cuántos ids caben en una consulta: especies-api
// pide los autores de una página de encuentros, que no pasa de 100.
const nombresPublicosMaximo = 100

// ErrIDsInvalidos: la lista de ids no se pudo leer o trae demasiados.
var ErrIDsInvalidos = errors.New("invalid ids")

// ParsearIDs lee "1,2,3" sin repetir ids. Una lista vacía es válida.
func ParsearIDs(valor string) ([]uint, error) {
	valor = strings.TrimSpace(valor)
	if valor == "" {
		return []uint{}, nil
	}
	partes := strings.Split(valor, ",")
	if len(partes) > nombresPublicosMaximo {
		return nil, fmt.Errorf("%w: more than %d", ErrIDsInvalidos, nombresPublicosMaximo)
	}
	vistos := make(map[uint]bool, len(partes))
	ids := make([]uint, 0, len(partes))
	for _, parte := range partes {
		id, err := strconv.ParseUint(strings.TrimSpace(parte), 10, 32)
		if err != nil || id == 0 {
			return nil, fmt.Errorf("%w: %q", ErrIDsInvalidos, parte)
		}
		if !vistos[uint(id)] {
			vistos[uint(id)] = true
			ids = append(ids, uint(id))
		}
	}
	return ids, nil
}

// NombrePublico es el crédito de una foto: solo id y nombre.
type NombrePublico struct {
	ID   uint   `json:"id"`
	Name string `json:"name"`
}

// NombresPublicos devuelve el nombre de quienes tienen el perfil público y la
// cuenta activa (ADR #36). Los demás no aparecen: igual que el 404 de
// GetPerfilPublico, no se distingue un perfil privado de uno inexistente.
func (s *AuthService) NombresPublicos(ids []uint) ([]NombrePublico, error) {
	nombres := []NombrePublico{}
	if len(ids) == 0 {
		return nombres, nil
	}
	if err := s.db.Model(&models.User{}).
		Select("id, name").
		Where("id IN ? AND perfil_publico = ? AND status = ?", ids, true, models.UserStatusActive).
		Order("id").
		Scan(&nombres).Error; err != nil {
		return nil, fmt.Errorf("database error: %w", err)
	}
	return nombres, nil
}
