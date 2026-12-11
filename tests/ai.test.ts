import { describe, expect, it } from 'vitest';
import { ANALYZE_PROMPT, Wire, extractJson, fromWire } from '@/ai/client';

describe('IA: respuesta del análisis de un video', () => {
  it('pide sólo lo que dice el video', () => {
    expect(ANALYZE_PROMPT).toContain('Sólo lo que dice el video');
  });

  it('acepta JSON incompleto, con valores raros o envuelto en texto, y lo deja limpio', () => {
    const raw =
      'Aquí va:\n```json\n{"title":"Arepas de quinua","topic":"Cocina","summary":"Receta fácil.","key_points":["Remojar 8 horas",""],"goals":[{"text":"Comer más quinua","category":"Rara"},{"text":" "}],"recipe":{"name":"Arepas de quinua","servings":"","ingredients":[{"item":"Quinua","quantity":"1 taza"},{"item":""}],"steps":["Remojar","Moler"," "]}}\n```';
    const a = fromWire(Wire.parse(extractJson(raw)), 'Título original');
    expect(a).toMatchObject({ title: 'Arepas de quinua', topic: 'Recetas', summary: 'Receta fácil.', keyPoints: ['Remojar 8 horas'] });
    expect(a.goals).toEqual([{ text: 'Comer más quinua', detail: undefined, caution: undefined, category: 'Otros hábitos' }]);
    expect(a.recipe).toEqual({ name: 'Arepas de quinua', servings: undefined, time: undefined, ingredients: [{ item: 'Quinua', quantity: '1 taza' }], steps: ['Remojar', 'Moler'], tips: [] });
  });

  it('sin receta, el tema es el que dice la IA y el título cae al original', () => {
    const a = fromWire(Wire.parse({ topic: 'Sueño', recipe: null }), 'Cómo dormir mejor');
    expect(a).toMatchObject({ topic: 'Sueño', title: 'Cómo dormir mejor' });
    expect(a.recipe).toBeUndefined();
  });

  it('sin JSON → error', () => {
    expect(() => extractJson('no entendí')).toThrow();
  });
});
