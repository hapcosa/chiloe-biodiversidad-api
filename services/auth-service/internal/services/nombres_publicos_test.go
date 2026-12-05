package services

import (
	"errors"
	"reflect"
	"strings"
	"testing"
)

func TestParsearIDs(t *testing.T) {
	casos := []struct {
		nombre  string
		entrada string
		ids     []uint
	}{
		{"vacío es una lista vacía", "", []uint{}},
		{"espacios alrededor", " 3, 1 ,2 ", []uint{3, 1, 2}},
		{"sin repetidos", "4,4,5,4", []uint{4, 5}},
	}
	for _, caso := range casos {
		t.Run(caso.nombre, func(t *testing.T) {
			ids, err := ParsearIDs(caso.entrada)
			if err != nil || !reflect.DeepEqual(ids, caso.ids) {
				t.Fatalf("ParsearIDs(%q) = %v, %v; queríamos %v", caso.entrada, ids, err, caso.ids)
			}
		})
	}
}

func TestParsearIDsRechaza(t *testing.T) {
	demasiados := strings.TrimSuffix(strings.Repeat("1,", nombresPublicosMaximo+1), ",")
	for _, entrada := range []string{"a", "1,,2", "0", "-3", "1.5", demasiados} {
		if _, err := ParsearIDs(entrada); !errors.Is(err, ErrIDsInvalidos) {
			t.Errorf("ParsearIDs(%.20q) err = %v; queríamos ErrIDsInvalidos", entrada, err)
		}
	}
}
