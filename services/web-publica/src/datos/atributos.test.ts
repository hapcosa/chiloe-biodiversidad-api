import { describe, expect, it } from 'vitest';
import { atributosDe } from './atributos';

describe('atributosDe', () => {
  it('aplana objetos anidados con etiquetas legibles', () => {
    const attrs = atributosDe({ fruto: { comestible: true, descripcion: 'baya roja' } });
    expect(attrs).toEqual([
      { clave: 'fruto.comestible', etiqueta: 'Fruto comestible', valor: 'Sí' },
      { clave: 'fruto.descripcion', etiqueta: 'Fruto', valor: 'Baya roja' },
    ]);
  });

  it('traduce enums del backend y mantiene listas', () => {
    const [tipo] = atributosDe({ tipo_planta: 'arbol' });
    expect(tipo?.valor).toBe('Árbol');
  });

  it('convierte los meses de floración y descarta valores fuera de rango', () => {
    const [floracion] = atributosDe({ floracion_meses: [10, 11, 13] });
    expect(floracion?.valor).toBe('Octubre, Noviembre');
  });

  it('omite vacíos y claves internas', () => {
    expect(atributosDe({ habitat: '', sonido_key: 'aves/x.mp3', nada: null })).toEqual([]);
  });

  it('una clave desconocida se muestra con una etiqueta derivada', () => {
    const [attr] = atributosDe({ uso_medicinal: 'infusión' });
    expect(attr?.etiqueta).toBe('Uso medicinal');
  });
});
