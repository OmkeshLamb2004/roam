import type { StyleSpecification } from 'maplibre-gl'

/** Preserve road hierarchy and label filters from the basemap while recolouring its ink. */
export function applyMapPalette(style: StyleSpecification, dark: boolean) {
  const c = dark
    ? {
        land: '#203029',
        park: '#344B3C',
        water: '#334F57',
        building: '#4C4E42',
        road: '#817C68',
        text: '#E3E5D6',
        halo: '#27392F',
        border: '#A18F72',
      }
    : {
        land: '#EEE9DD',
        park: '#D0DAC5',
        water: '#9FB7BA',
        building: '#D7CBB8',
        road: '#CAAF83',
        text: '#39483D',
        halo: '#F6F2E8',
        border: '#93816C',
      }
  for (const layer of style.layers) {
    const source = 'source-layer' in layer ? layer['source-layer'] : ''
    if (layer.type === 'background') {
      layer.paint = { ...layer.paint, 'background-color': c.land }
      continue
    }
    if (layer.type === 'fill') {
      const col =
        source === 'water'
          ? c.water
          : source === 'building'
            ? c.building
            : source === 'park' || source === 'landcover'
              ? c.park
              : source === 'landuse'
                ? c.land
                : undefined
      if (col) layer.paint = { ...layer.paint, 'fill-color': col }
    } else if (layer.type === 'line') {
      const col =
        source === 'waterway'
          ? c.water
          : source === 'boundary'
            ? c.border
            : source === 'transportation'
              ? c.road
              : undefined
      if (col) layer.paint = { ...layer.paint, 'line-color': col }
    } else if (layer.type === 'symbol' && layer.layout?.['text-field'])
      layer.paint = { ...layer.paint, 'text-color': c.text, 'text-halo-color': c.halo }
  }
  return style
}
