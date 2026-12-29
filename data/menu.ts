export const PHONE = '2347019553182'

type Row = [name: string, price: number, note?: string]
const raw: Record<string, Row[]> = {
  'English breakfast': [['Pancakes/Crepes', 3000, '3 pcs'], ['Sandwich', 2500], ['Fluffy vanilla waffles', 3000, '3 pcs'], ['Fluffy chocolate waffles', 3000, '3 pcs']],
  'African breakfast': [['Boiled Plantain & Egg', 4500], ['Fried Plantain & Egg', 4500], ['Fried Yam & Egg', 4500], ['Boiled Yam & Egg', 4500], ['Pepper Sauce', 1000], ['Fried Yam & Plantain with Egg', 7000]],
  'Protein': [['Chicken', 3000], ['Peppered Snail Kebab', 6000], ['Peppered Beef Kebab', 4000]],
  'Appetizers': [['Snail & Dodo Skewer', 7000, '2 skewers'], ['Beef & Dodo Skewer', 6000, '2 skewers']],
  'Desserts': [['Mini cake loafs', 2100, '2 pcs'], ['Muffins', 2000, '3 pcs'], ['Cake Parfait', 3000]],
  'Drinks': [['Watermelon juice', 2000, 'Freshly squeezed'], ['Pineapple juice', 2000, 'Freshly squeezed'], ['The Breakfast Munch Special Fruit Blast', 2500]],
  'African food box': [['Small Box', 17500], ['Big Box', 35000], ['Fries Combo Box', 18000]],
  'English combo box': [['Classic English Breakfast', 9000], ['Mini English Breakfast', 10000], ['Medium Box', 15000], ['Big Box', 30000]],
  'Party combos': [['Party Jollof + Dodo & Protein', 4500], ['Party Jollof + Dodo & Protein + Juice', 6000], ['Party Jollof + Chicken', 3500]]
}

export const menu = Object.entries(raw).map(([title, rows]) => ({
  title,
  slug: title.toLowerCase().replace(/ /g, '-'),
  items: rows.map(([name, price, note]) => ({ id: `${title}:${name}`, name, price, note, section: title }))
}))
