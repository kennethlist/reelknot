import { generateBooklet, PAPER_SIZES } from './booklet.js'
import { TEMPLATES, GROUPS } from './templates.js'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

// Presets fill all eight page slots (and the ruler toggle) in one go; the
// pages can still be changed one at a time afterwards.
const PRESETS = {
  planner: {
    label: 'Planner',
    pages: ['weekSplit', 'address', 'twoMonths', 'ledger', 'ledger', 'lined', 'weekSplit', 'lined'],
    // Page 1 leads with next week; page 7 anchors to the current week.
    weeks: ['1', 'auto', 'auto', 'auto', 'auto', 'auto', '0', 'auto'],
  },
  notes: {
    label: 'Notes',
    pages: ['dotgrid', 'dotgrid', 'lined', 'lined', 'lined', 'lined', 'blank', 'blank'],
    showRuler: true,
  },
  reference: {
    label: 'Reference',
    pages: ['conversions', 'shopTable', 'tempTable', 'weights', 'speedTable', 'areaSheet', 'kitchenSheet', 'mathSheet'],
    showRuler: true,
  },
  workout: {
    label: 'Workout',
    pages: ['sevenMinB', 'legs', 'stretches', 'taisoA', 'taisoB', 'dumbbellFullA', 'dumbbellFullB', 'sevenMinA'],
  },
  hamRadio: {
    label: 'Ham radio',
    pages: ['radioFreqs', 'phoneticsSheet', 'electronicsSheet', 'lined', 'lined', 'qcodeSheet', 'morseTree', 'electrical'],
  },
  hamLog: {
    label: 'Ham radio log book',
    pages: ['radiolog', 'radiolog', 'radiolog', 'bandPlan', 'phoneticsSheet', 'radiolog', 'radiolog', 'radiolog'],
  },
  knots: {
    label: 'Knots',
    pages: ['ropeKnots', 'ropeKnots2', 'cloveHitch', 'truckersHitch', 'tautLine', 'prusik', 'fishingKnots', 'fishingKnots2'],
    showRuler: true,
  },
  mtg: {
    label: 'Magic: The Gathering',
    pages: ['mtgReference', 'mtgLife', 'mtgLife', 'mtgLife', 'mtgCommander', 'mtgCommander', 'mtgMatchLog', 'mtgMatchLog'],
  },
  mtgCommander: {
    label: 'MTG Commander score card',
    pages: ['mtgReference', 'mtgCommander', 'mtgCommander', 'mtgCommander', 'mtgColumns4', 'mtgColumns4', 'mtgCommander', 'mtgCommander'],
  },
  mtgLimited: {
    label: 'MTG Limited score card',
    pages: ['mtgReference', 'mtgLife', 'mtgLife', 'mtgLife', 'mtgColumns', 'mtgColumns', 'mtgMatchLog', 'mtgMatchLog'],
  },
  mtgRules: {
    label: 'MTG rules booklet',
    pages: ['mtgReference', 'mtgRulesTurn', 'mtgRulesCombat', 'mtgRulesKeywords', 'mtgRulesZones', 'mtgRulesCommander', 'mtgRulesRulings', 'mtgRulesEvents'],
  },
}
const DEFAULT_PRESET = 'planner'

const WEEK_CHOICES = [
  ['auto', 'Auto'],
  ['0', 'This week'],
  ['1', 'Next week'],
  ['2', '+2 weeks'],
  ['3', '+3 weeks'],
]

const els = {
  preset: document.getElementById('preset'),
  preset2: document.getElementById('preset2'),
  paper: document.getElementById('paper'),
  sides: document.getElementById('sides'),
  title: document.getElementById('title'),
  subtitle: document.getElementById('subtitle'),
  title2: document.getElementById('title2'),
  subtitle2: document.getElementById('subtitle2'),
  month: document.getElementById('month'),
  year: document.getElementById('year'),
  showGuides: document.getElementById('showGuides'),
  showPageNumbers: document.getElementById('showPageNumbers'),
  showRuler: document.getElementById('showRuler'),
  highContrast: document.getElementById('highContrast'),
  showGuides2: document.getElementById('showGuides2'),
  showPageNumbers2: document.getElementById('showPageNumbers2'),
  showRuler2: document.getElementById('showRuler2'),
  highContrast2: document.getElementById('highContrast2'),
  pages: document.getElementById('pages'),
  pages2: document.getElementById('pages2'),
  pagesHeading: document.getElementById('pagesHeading'),
  preview: document.getElementById('preview'),
  download: document.getElementById('download'),
}

for (const [key, { label }] of Object.entries(PAPER_SIZES)) {
  els.paper.add(new Option(label, key))
}

MONTHS.forEach((name, i) => els.month.add(new Option(name, i)))
const now = new Date()
els.month.value = now.getMonth()
els.year.value = now.getFullYear()

// One booklet's preset menu, eight page rows and its own toggles (guides,
// page numbers, ruler, contrast), so each side of a double-sided sheet is
// set independently. Applying a preset also sets that booklet's ruler toggle.
function createBookletPicker(presetSelect, container, toggles) {
  for (const el of Object.values(toggles)) el.addEventListener('input', scheduleUpdate)

  for (const [key, { label }] of Object.entries(PRESETS)) {
    presetSelect.add(new Option(label, key))
  }
  presetSelect.add(new Option('Custom', 'custom'))

  const rows = Array.from({ length: 8 }, (_, i) => {
    const row = document.createElement('div')
    row.className = 'field-row'
    const label = document.createElement('label')
    label.textContent = `Page ${i + 1}`
    const select = document.createElement('select')
    for (const group of GROUPS) {
      const optgroup = document.createElement('optgroup')
      optgroup.label = group
      for (const [key, tpl] of Object.entries(TEMPLATES)) {
        if (tpl.group === group) optgroup.append(new Option(tpl.label, key))
      }
      select.append(optgroup)
    }
    // Month picker, shown only for month-calendar templates. 'Auto' continues
    // from the previous calendar page on the sheet.
    const monthSelect = document.createElement('select')
    monthSelect.className = 'page-month'
    monthSelect.add(new Option('Auto', 'auto'))
    MONTHS.forEach((name, m) => monthSelect.add(new Option(name.slice(0, 3), m)))
    monthSelect.value = 'auto'
    monthSelect.addEventListener('input', scheduleUpdate)
    // Week picker for week-based templates ('Auto' continues from the
    // previous week page; explicit choices are offsets from the current week).
    const weekSelect = document.createElement('select')
    weekSelect.className = 'page-month'
    for (const [value, text] of WEEK_CHOICES) {
      weekSelect.add(new Option(text, value))
    }
    weekSelect.addEventListener('input', scheduleUpdate)
    const syncPickerVisibility = () => {
      monthSelect.style.display = TEMPLATES[select.value]?.usesMonth ? '' : 'none'
      weekSelect.style.display = TEMPLATES[select.value]?.usesWeek ? '' : 'none'
    }
    select.addEventListener('input', () => {
      syncPickerVisibility()
      presetSelect.value = 'custom'
      scheduleUpdate()
    })
    row.append(label, select, monthSelect, weekSelect)
    container.append(row)
    return { select, monthSelect, weekSelect, syncPickerVisibility }
  })

  function applyPreset(key) {
    const preset = PRESETS[key]
    if (!preset) return
    rows.forEach((r, i) => {
      r.select.value = preset.pages[i]
      r.monthSelect.value = preset.months?.[i] ?? 'auto'
      r.weekSelect.value = preset.weeks?.[i] ?? 'auto'
      r.syncPickerVisibility()
    })
    toggles.showRuler.checked = Boolean(preset.showRuler)
  }

  presetSelect.addEventListener('input', () => {
    applyPreset(presetSelect.value)
    scheduleUpdate()
  })

  return {
    applyPreset(key) {
      presetSelect.value = key
      applyPreset(key)
    },
    read: () => ({
      pages: rows.map((r) => r.select.value),
      pageMonths: rows.map((r) => r.monthSelect.value),
      pageWeeks: rows.map((r) => r.weekSelect.value),
      ...Object.fromEntries(Object.entries(toggles).map(([key, el]) => [key, el.checked])),
    }),
  }
}

const booklet1 = createBookletPicker(els.preset, els.pages, {
  showGuides: els.showGuides,
  showPageNumbers: els.showPageNumbers,
  showRuler: els.showRuler,
  highContrast: els.highContrast,
})
const booklet2 = createBookletPicker(els.preset2, els.pages2, {
  showGuides: els.showGuides2,
  showPageNumbers: els.showPageNumbers2,
  showRuler: els.showRuler2,
  highContrast: els.highContrast2,
})
booklet1.applyPreset(DEFAULT_PRESET)
booklet2.applyPreset('notes')

function syncSides() {
  const duplex = els.sides.value === 'duplex'
  document.body.classList.toggle('duplex', duplex)
  els.pagesHeading.textContent = duplex ? 'First booklet' : 'Pages'
}
syncSides()
els.sides.addEventListener('input', syncSides)

function readSettings() {
  // Sunday of the current week; week pages advance from here.
  const today = new Date()
  const sunday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay())
  return {
    weekStart: sunday.getTime(),
    paper: els.paper.value,
    duplex: els.sides.value === 'duplex',
    title: els.title.value,
    subtitle: els.subtitle.value,
    month: Number(els.month.value),
    year: Number(els.year.value) || now.getFullYear(),
    ...booklet1.read(),
    second: {
      title: els.title2.value,
      subtitle: els.subtitle2.value,
      ...booklet2.read(),
    },
  }
}

let currentUrl = null
let currentBytes = null

async function update() {
  currentBytes = await generateBooklet(readSettings())
  const blob = new Blob([currentBytes], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  els.preview.src = `${url}#view=Fit`
  if (currentUrl) URL.revokeObjectURL(currentUrl)
  currentUrl = url
}

let timer = null
function scheduleUpdate() {
  clearTimeout(timer)
  timer = setTimeout(() => update().catch(console.error), 150)
}

for (const el of [els.paper, els.sides, els.title, els.subtitle, els.title2, els.subtitle2, els.month, els.year]) {
  el.addEventListener('input', scheduleUpdate)
}

els.download.addEventListener('click', () => {
  if (!currentBytes) return
  const blob = new Blob([currentBytes], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'booklet.pdf'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
})

update().catch(console.error)
