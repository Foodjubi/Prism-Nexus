/** Display labels are separate from save IDs, configuration IDs and server receipts. */
export const gameTitles = {
  'crystal-rush':'Crystal Rush',
  'abyssal-surge':'Ocean Rush',
  'prism-fusion':'Crystal Fusion',
  plinko:'Plinko',
  'sky-flight':'Sky Flight',
  'rocket-rise':'Rocket Rise',
  'chicken-wheel':'Crazy Chicken',
  wheel:'Roue de la fortune',
} as const;
export type CatalogueGame = keyof typeof gameTitles;
export const catalogueCategories = ['machines','events','tables','arcade'] as const;
export type CatalogueCategory = typeof catalogueCategories[number];
export const categoryTitles:Record<CatalogueCategory,string> = {machines:'Machines',events:'Événements',tables:'Tables',arcade:'Arcade'};
export function gameTitle(id:CatalogueGame):string {return gameTitles[id];}
