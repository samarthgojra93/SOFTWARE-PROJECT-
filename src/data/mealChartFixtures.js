'use strict';

/**
 * Fixtures for the mess-chart ingestion pipeline.
 *
 * SAMPLE_CHART_TEXT, SAMPLE_CSV and EXPECTED_SAMPLE_SUMMARY are all derived
 * from CHART_DAYS below so the pasted text, the CSV export and the expected
 * item count can never drift apart: every `{ qty, unit, item }` entry is
 * exactly one line of text and exactly one CSV row.
 *
 * Shape of the text (what the text-parser fallback has to handle):
 *
 *   Monday
 *   Breakfast: 2 roti, 1 cup curd, 1 glass milk
 *   Lunch: 1 katori rice, 1 bowl dal, 1 bowl palak sabzi
 *   Snacks: 1 banana, 1 biscuit
 *   Dinner: 2 roti, 1 bowl rajma, 1 bowl curd rice
 *
 * Each entry is `{ qty, unit, item }`: `unit` is the mess serving word
 * (bowl / katori / glass / plate / cup) and is empty for countable items
 * (roti, banana, biscuit, ...), so the text renders verbatim as
 * `${qty}${unit ? ' ' + unit : ''} ${item}` and the CSV item column carries
 * exactly what follows the quantity in the pasted line ("bowl dal", "roti").
 */

const MEAL_LABELS = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'];

const CHART_DAYS = [
  {
    day: 'Monday',
    meals: {
      Breakfast: [
        { qty: 2, unit: '', item: 'masala dosa' },
        { qty: 1, unit: 'bowl', item: 'sambar' },
        { qty: 1, unit: 'glass', item: 'milk' },
      ],
      Lunch: [
        { qty: 1, unit: 'katori', item: 'rice' },
        { qty: 1, unit: 'bowl', item: 'dal' },
        { qty: 1, unit: 'bowl', item: 'palak sabzi' },
        { qty: 1, unit: '', item: 'roti' },
      ],
      Snacks: [
        { qty: 1, unit: '', item: 'banana' },
        { qty: 2, unit: '', item: 'biscuit' },
      ],
      Dinner: [
        { qty: 2, unit: '', item: 'roti' },
        { qty: 1, unit: 'bowl', item: 'rajma' },
        { qty: 1, unit: 'bowl', item: 'curd rice' },
      ],
    },
  },
  {
    day: 'Tuesday',
    meals: {
      Breakfast: [
        { qty: 1, unit: 'plate', item: 'poha' },
        { qty: 1, unit: 'glass', item: 'milk' },
        { qty: 1, unit: '', item: 'boiled egg' },
      ],
      Lunch: [
        { qty: 1, unit: 'katori', item: 'rice' },
        { qty: 1, unit: 'bowl', item: 'chole' },
        { qty: 1, unit: 'bowl', item: 'raita' },
      ],
      Snacks: [
        { qty: 1, unit: '', item: 'apple' },
        { qty: 2, unit: '', item: 'biscuit' },
      ],
      Dinner: [
        { qty: 2, unit: '', item: 'roti' },
        { qty: 1, unit: 'bowl', item: 'egg curry' },
        { qty: 1, unit: 'bowl', item: 'dal' },
      ],
    },
  },
  {
    day: 'Wednesday',
    meals: {
      Breakfast: [
        { qty: 3, unit: '', item: 'idli' },
        { qty: 1, unit: 'bowl', item: 'sambar' },
        { qty: 1, unit: 'glass', item: 'milk' },
      ],
      Lunch: [
        { qty: 1, unit: 'katori', item: 'rice' },
        { qty: 1, unit: 'bowl', item: 'rasam' },
        { qty: 1, unit: 'bowl', item: 'mixed veg' },
        { qty: 1, unit: 'cup', item: 'curd' },
      ],
      Snacks: [
        { qty: 1, unit: 'bowl', item: 'sprouts chat' },
        { qty: 1, unit: '', item: 'banana' },
      ],
      Dinner: [
        { qty: 2, unit: '', item: 'roti' },
        { qty: 1, unit: 'bowl', item: 'soya chunk curry' },
        { qty: 1, unit: 'bowl', item: 'palak sabzi' },
      ],
    },
  },
  {
    day: 'Thursday',
    meals: {
      Breakfast: [
        { qty: 2, unit: '', item: 'aloo paratha' },
        { qty: 1, unit: 'cup', item: 'curd' },
        { qty: 1, unit: 'glass', item: 'milk' },
      ],
      Lunch: [
        { qty: 1, unit: 'katori', item: 'veg biryani' },
        { qty: 1, unit: 'bowl', item: 'raita' },
        { qty: 1, unit: 'bowl', item: 'dal' },
      ],
      Snacks: [
        { qty: 1, unit: '', item: 'orange' },
        { qty: 2, unit: '', item: 'biscuit' },
      ],
      Dinner: [
        { qty: 2, unit: '', item: 'roti' },
        { qty: 1, unit: 'bowl', item: 'chole' },
        { qty: 1, unit: 'bowl', item: 'salad' },
      ],
    },
  },
  {
    day: 'Friday',
    meals: {
      Breakfast: [
        { qty: 1, unit: 'plate', item: 'upma' },
        { qty: 1, unit: 'glass', item: 'milk' },
        { qty: 1, unit: '', item: 'boiled egg' },
      ],
      Lunch: [
        { qty: 1, unit: 'katori', item: 'rice' },
        { qty: 1, unit: 'bowl', item: 'dal' },
        { qty: 1, unit: 'bowl', item: 'bhindi sabzi' },
      ],
      Snacks: [
        { qty: 1, unit: '', item: 'banana' },
        { qty: 1, unit: '', item: 'biscuit' },
      ],
      Dinner: [
        { qty: 2, unit: '', item: 'roti' },
        { qty: 1, unit: 'bowl', item: 'fish curry' },
        { qty: 1, unit: 'bowl', item: 'curd rice' },
      ],
    },
  },
  {
    day: 'Saturday',
    meals: {
      Breakfast: [
        { qty: 2, unit: '', item: 'plain dosa' },
        { qty: 1, unit: 'bowl', item: 'sambar' },
        { qty: 1, unit: 'glass', item: 'milk' },
      ],
      Lunch: [
        { qty: 1, unit: 'katori', item: 'rice' },
        { qty: 1, unit: 'bowl', item: 'rajma' },
        { qty: 1, unit: 'bowl', item: 'raita' },
      ],
      Snacks: [
        { qty: 1, unit: 'bowl', item: 'sprouts chat' },
        { qty: 1, unit: '', item: 'apple' },
      ],
      Dinner: [
        { qty: 2, unit: '', item: 'roti' },
        { qty: 1, unit: 'bowl', item: 'egg curry' },
        { qty: 1, unit: 'bowl', item: 'mixed veg' },
      ],
    },
  },
  {
    day: 'Sunday',
    meals: {
      Breakfast: [
        { qty: 3, unit: '', item: 'idli' },
        { qty: 1, unit: 'bowl', item: 'sambar' },
        { qty: 1, unit: 'glass', item: 'milk' },
      ],
      Lunch: [
        { qty: 1, unit: 'katori', item: 'rice' },
        { qty: 1, unit: 'bowl', item: 'dal' },
        { qty: 1, unit: 'bowl', item: 'palak sabzi' },
        { qty: 1, unit: '', item: 'roti' },
      ],
      Snacks: [
        { qty: 1, unit: '', item: 'banana' },
        { qty: 2, unit: '', item: 'biscuit' },
      ],
      Dinner: [
        { qty: 2, unit: '', item: 'roti' },
        { qty: 1, unit: 'bowl', item: 'soya chunk curry' },
        { qty: 1, unit: 'bowl', item: 'rasam' },
      ],
    },
  },
];

/** Renders one entry exactly the way it appears in the pasted chart. */
const renderItem = (it) => `${it.qty}${it.unit ? ' ' + it.unit : ''} ${it.item}`;

/** Pasted hostel mess chart: 7 days x 4 meals, quantities and Hindi mess names. */
const SAMPLE_CHART_TEXT = CHART_DAYS.map((d) =>
  [
    d.day,
    ...MEAL_LABELS.map(
      (meal) => `${meal}: ${d.meals[meal].map(renderItem).join(', ')}`,
    ),
  ].join('\n'),
).join('\n\n');

/** The same chart as CSV; one row per item line of SAMPLE_CHART_TEXT. */
const SAMPLE_CSV = ['day,meal,item,quantity']
  .concat(
    CHART_DAYS.flatMap((d) =>
      MEAL_LABELS.flatMap((meal) =>
        d.meals[meal].map((it) => {
          const item = it.unit ? `${it.unit} ${it.item}` : it.item;
          return `${d.day},${meal},${item},${it.qty}`;
        }),
      ),
    ),
  )
  .join('\n');

/** Mimics text scraped out of a scanned mess-chart PDF: table-ish, ragged spacing. */
const SAMPLE_PDF_TEXT = `HOSTEL NO. 7 - WEEKLY MESS CHART
Week 42  (06 Oct - 12 Oct)

DAY        MEAL        ITEMS
----       ----        -----
Monday     Breakfast   2 masala dosa,  1 bowl sambar, 1 glass milk
           Lunch       1 katori rice, 1 bowl dal, 1 bowl palak sabzi
                       1 roti
           Snacks      1 banana, 2 biscuit
           Dinner      2 roti, 1 bowl rajma, 1 bowl curd rice

Tuesday    Breakfast   1 plate poha, 1 glass milk, 1 boiled egg
           Lunch       1 katori rice, 1 bowl chole, 1 bowl raita
           Snacks      1 apple, 2 biscuit
           Dinner      2 roti, 1 bowl egg curry, 1 bowl dal

Wednesday  Breakfast   3 idli, 1 bowl sambar, 1 glass milk
           Lunch       1 katori rice, 1 bowl rasam, 1 bowl mixed veg
                       1 cup curd
           Snacks      1 bowl sprouts chat, 1 banana
           Dinner      2 roti, 1 bowl soya chunk curry, 1 bowl palak sabzi

Page 2 of 2

DAY        MEAL        ITEMS
----       ----        -----
Thursday   Breakfast   2 aloo paratha, 1 cup curd, 1 glass milk
           Lunch       1 katori veg biryani, 1 bowl raita, 1 bowl dal
           Snacks      1 orange, 2 biscuit
           Dinner      2 roti, 1 bowl chole, 1 bowl salad

Friday     Breakfast   1 plate upma, 1 glass milk, 1 boiled egg
           Lunch       1 katori rice, 1 bowl dal, 1 bowl bhindi sabzi
           Snacks      1 banana, 1 biscuit
           Dinner      2 roti, 1 bowl fish curry, 1 bowl curd rice

Saturday   Breakfast   2 plain dosa, 1 bowl sambar, 1 glass milk
           Lunch       1 katori rice, 1 bowl rajma, 1 bowl raita
           Snacks      1 bowl sprouts chat, 1 apple
           Dinner      2 roti, 1 bowl egg curry, 1 bowl mixed veg

Sunday     Breakfast   3 idli, 1 bowl sambar, 1 glass milk
           Lunch       1 katori rice, 1 bowl dal, 1 bowl palak sabzi
                       1 roti
           Snacks      1 banana, 2 biscuit
           Dinner      2 roti, 1 bowl soya chunk curry, 1 bowl rasam

Note: menu may change without notice.
Generated by MessMate v2.1
End of chart.
`;

/** Count of individual item lines across the whole week. */
const totalItems = CHART_DAYS.reduce(
  (sum, d) => sum + MEAL_LABELS.reduce((n, meal) => n + d.meals[meal].length, 0),
  0,
);

const EXPECTED_SAMPLE_SUMMARY = {
  totalItems,
  daysCovered: CHART_DAYS.length,
  containsItem: 'roti',
};

/**
 * Hand-built chart in the exact shape the text parser and the Gemini
 * extractor must produce; used to test extractedChartSchema validation.
 * Mirrors the first three days of SAMPLE_CHART_TEXT, with countable items
 * normalized to unit 'piece' the way a parser would.
 */
const FIXTURE_CHART_JSON = {
  days: [
    {
      day: 'monday',
      meals: {
        breakfast: [
          { rawText: '2 masala dosa', quantity: 2, unit: 'piece' },
          { rawText: '1 bowl sambar', quantity: 1, unit: 'bowl' },
          { rawText: '1 glass milk', quantity: 1, unit: 'glass' },
        ],
        lunch: [
          { rawText: '1 katori rice', quantity: 1, unit: 'katori' },
          { rawText: '1 bowl dal', quantity: 1, unit: 'bowl' },
          { rawText: '1 bowl palak sabzi', quantity: 1, unit: 'bowl' },
          { rawText: '1 roti', quantity: 1, unit: 'piece' },
        ],
        snacks: [
          { rawText: '1 banana', quantity: 1, unit: 'piece' },
          { rawText: '2 biscuit', quantity: 2, unit: 'piece' },
        ],
        dinner: [
          { rawText: '2 roti', quantity: 2, unit: 'piece' },
          { rawText: '1 bowl rajma', quantity: 1, unit: 'bowl' },
          { rawText: '1 bowl curd rice', quantity: 1, unit: 'bowl' },
        ],
      },
    },
    {
      day: 'tuesday',
      meals: {
        breakfast: [
          { rawText: '1 plate poha', quantity: 1, unit: 'plate' },
          { rawText: '1 glass milk', quantity: 1, unit: 'glass' },
          { rawText: '1 boiled egg', quantity: 1, unit: 'piece' },
        ],
        lunch: [
          { rawText: '1 katori rice', quantity: 1, unit: 'katori' },
          { rawText: '1 bowl chole', quantity: 1, unit: 'bowl' },
          { rawText: '1 bowl raita', quantity: 1, unit: 'bowl' },
        ],
        snacks: [
          { rawText: '1 apple', quantity: 1, unit: 'piece' },
          { rawText: '2 biscuit', quantity: 2, unit: 'piece' },
        ],
        dinner: [
          { rawText: '2 roti', quantity: 2, unit: 'piece' },
          { rawText: '1 bowl egg curry', quantity: 1, unit: 'bowl' },
          { rawText: '1 bowl dal', quantity: 1, unit: 'bowl' },
        ],
      },
    },
    {
      day: 'wednesday',
      meals: {
        breakfast: [
          { rawText: '3 idli', quantity: 3, unit: 'piece' },
          { rawText: '1 bowl sambar', quantity: 1, unit: 'bowl' },
          { rawText: '1 glass milk', quantity: 1, unit: 'glass' },
        ],
        lunch: [
          { rawText: '1 katori rice', quantity: 1, unit: 'katori' },
          { rawText: '1 bowl rasam', quantity: 1, unit: 'bowl' },
          { rawText: '1 bowl mixed veg', quantity: 1, unit: 'bowl' },
          { rawText: '1 cup curd', quantity: 1, unit: 'cup' },
        ],
        snacks: [
          { rawText: '1 bowl sprouts chat', quantity: 1, unit: 'bowl' },
          { rawText: '1 banana', quantity: 1, unit: 'piece' },
        ],
        dinner: [
          { rawText: '2 roti', quantity: 2, unit: 'piece' },
          { rawText: '1 bowl soya chunk curry', quantity: 1, unit: 'bowl' },
          { rawText: '1 bowl palak sabzi', quantity: 1, unit: 'bowl' },
        ],
      },
    },
  ],
  notes: 'Extracted from the hostel mess chart pasted on the notice board.',
};

module.exports = {
  SAMPLE_CHART_TEXT,
  SAMPLE_CSV,
  SAMPLE_PDF_TEXT,
  EXPECTED_SAMPLE_SUMMARY,
  FIXTURE_CHART_JSON,
};
