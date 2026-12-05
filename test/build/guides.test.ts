import fs from 'node:fs'

// Namen anderer Anbieter, die auf keiner Seite stehen dürfen. Die Liste liegt bewusst nicht im öffentlichen
// Repo (.superpowers/ ist ausgeschlossen); fehlt sie, entfällt nur diese eine Prüfung.
const NAMES_FILE = '.superpowers/competitors.txt'
const others = fs.existsSync(NAMES_FILE) ? fs.readFileSync(NAMES_FILE, 'utf8').split('\n').map((s) => s.trim()).filter(Boolean) : []
import { describe, expect, it } from 'vitest'
import { listDistPages, readDist } from '../helpers/dist.ts'

const GUIDES: Record<string, string> = {
  'nebenkostenabrechnung-erstellen': 'nebenkostenabrechnung erstellen',
  'nebenkostenabrechnung-vorlage': 'nebenkostenabrechnung vorlage',
  'nebenkostenabrechnung-excel': 'nebenkostenabrechnung',
  'nebenkostenabrechnung-frist': 'frist',
  'umlagefaehige-nebenkosten': 'umlagefähige nebenkosten',
  heizkostenabrechnung: 'heizkostenabrechnung',
  'nebenkostenabrechnung-steuer': 'steuererklärung',
}

describe('Ratgeberseiten', () => {
  it.each(Object.entries(GUIDES))('%s: Suchbegriff im Titel, belegt, ohne andere Anbieter', (slug, keyword) => {
    const doc = readDist(`/${slug}`)
    expect(doc.querySelector('title')?.text.toLowerCase()).toContain(keyword)
    expect(doc.querySelector('h1')?.text.toLowerCase()).toContain(keyword.split(' ')[0])
    expect(doc.querySelector('#quellen')?.text).toMatch(/BGB|BetrKV|HeizkostenV|CO2KostAufG|EStG/)
    const text = (doc.querySelector('main')?.text ?? '').toLowerCase()
    for (const name of others) expect(text, name).not.toContain(name.toLowerCase())
  })

  it('verlinkt auf der Vorlage-Seite das Muster als echtes, kleines PDF', () => {
    expect(readDist('/nebenkostenabrechnung-vorlage').querySelector('a[href="/downloads/beispiel-nebenkostenabrechnung.pdf"]')).not.toBeNull()
    const pdf = fs.readFileSync('public/downloads/beispiel-nebenkostenabrechnung.pdf')
    expect(pdf.subarray(0, 4).toString()).toBe('%PDF')
    expect(pdf.length).toBeLessThan(1024 * 1024)
  })

  it('hat auf der Frist-Seite den Fristenrechner und auf der Heizkosten-Seite Rechner und Stufentabelle', () => {
    expect(readDist('/nebenkostenabrechnung-frist').querySelector('[data-deadline-calc]')).not.toBeNull()
    const heating = readDist('/heizkostenabrechnung')
    expect(heating.querySelector('[data-heating-calc]')).not.toBeNull()
    expect(heating.querySelector('main')?.text).toContain('ab 52')
    expect(heating.querySelector('#quellen')?.text).toContain('CO2KostAufG')
  })

  it('beantwortet die Frage nach dem Excel-Import ehrlich: Einlesen per CSV, Haus und Kosten von Hand', () => {
    const text = readDist('/nebenkostenabrechnung-excel').querySelector('main')?.text ?? ''
    expect(text).toContain('als CSV-Datei und lesen sie in Mietfuchs ein')
    expect(text).toContain('Haus, Wohnungen und die Kosten des Jahres tragen Sie einmal ein')
    expect(text).not.toContain('Einen Import aus Excel gibt es nicht')
  })

  it('verlinkt jede Ratgeberseite in der Übersicht', () => {
    const list = readDist('/ratgeber')
    for (const slug of Object.keys(GUIDES)) expect(list.querySelector(`a[href="/${slug}"]`), slug).not.toBeNull()
  })

  it('verlinkt jede Ratgeberseite und die Übersicht im Fuß jeder Seite', () => {
    for (const page of listDistPages()) {
      const footer = readDist(page).querySelector('footer nav[aria-label=Ratgeber]')
      expect(footer, page).not.toBeNull()
      for (const slug of [...Object.keys(GUIDES), 'ratgeber']) expect(footer?.querySelector(`a[href="/${slug}"]`), `${page} → ${slug}`).not.toBeNull()
    }
  })
})
