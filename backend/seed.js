// Seed data for products
const SEED_PRODUCTS = [
  { name: 'Fresh Tomatoes',    category: 'vegetables', price: 40,  unit: 'kg',     stock: 80,  availability: 'available',   emoji: '🍅', description: 'Farm-fresh juicy tomatoes, perfect for cooking' },
  { name: 'Broccoli',          category: 'vegetables', price: 65,  unit: 'piece',  stock: 25,  availability: 'available',   emoji: '🥦', description: 'Crisp green broccoli florets, rich in nutrients' },
  { name: 'Carrots',           category: 'vegetables', price: 35,  unit: 'kg',     stock: 60,  availability: 'available',   emoji: '🥕', description: 'Sweet crunchy carrots, ideal for juicing & cooking' },
  { name: 'Spinach',           category: 'vegetables', price: 20,  unit: 'pack',   stock: 40,  availability: 'available',   emoji: '🥬', description: 'Tender baby spinach leaves, freshly washed' },
  { name: 'Bell Peppers',      category: 'vegetables', price: 55,  unit: 'piece',  stock: 8,   availability: 'limited',     emoji: '🫑', description: 'Colourful mixed bell peppers, sweet & crunchy' },
  { name: 'Potatoes',          category: 'vegetables', price: 28,  unit: 'kg',     stock: 0,   availability: 'unavailable', emoji: '🥔', description: 'Premium quality potatoes for all uses' },
  { name: 'Red Apples',        category: 'fruits',     price: 120, unit: 'kg',     stock: 50,  availability: 'available',   emoji: '🍎', description: 'Sweet & crunchy Shimla apples, handpicked' },
  { name: 'Bananas',           category: 'fruits',     price: 50,  unit: 'dozen',  stock: 60,  availability: 'available',   emoji: '🍌', description: 'Ripe & sweet bananas, energy-packed snack' },
  { name: 'Oranges',           category: 'fruits',     price: 80,  unit: 'kg',     stock: 35,  availability: 'available',   emoji: '🍊', description: 'Juicy navel oranges, rich in Vitamin C' },
  { name: 'Mangoes',           category: 'fruits',     price: 150, unit: 'kg',     stock: 5,   availability: 'limited',     emoji: '🥭', description: 'Premium Alphonso mangoes, king of fruits' },
  { name: 'Full Cream Milk',   category: 'dairy',      price: 60,  unit: 'litre',  stock: 100, availability: 'available',   emoji: '🥛', description: 'Farm-fresh pasteurised full cream milk' },
  { name: 'Cheddar Cheese',    category: 'dairy',      price: 180, unit: 'pack',   stock: 20,  availability: 'available',   emoji: '🧀', description: 'Aged cheddar cheese block, 200g pack' },
  { name: 'Farm Eggs',         category: 'dairy',      price: 90,  unit: 'dozen',  stock: 200, availability: 'available',   emoji: '🥚', description: 'Free-range farm eggs, rich in protein' },
  { name: 'Whole Wheat Bread', category: 'bakery',     price: 55,  unit: 'pack',   stock: 30,  availability: 'available',   emoji: '🍞', description: '100% whole wheat sandwich bread, freshly baked' },
  { name: 'Croissants',        category: 'bakery',     price: 40,  unit: 'piece',  stock: 15,  availability: 'available',   emoji: '🥐', description: 'Buttery flaky croissants, baked fresh daily' },
  { name: 'Basmati Rice',      category: 'pantry',     price: 130, unit: 'kg',     stock: 200, availability: 'available',   emoji: '🌾', description: 'Long-grain aromatic basmati rice, premium quality' },
  { name: 'Olive Oil',         category: 'pantry',     price: 650, unit: 'pack',   stock: 12,  availability: 'limited',     emoji: '🫒', description: 'Extra-virgin cold-pressed olive oil, 500ml' },
  { name: 'Pasta',             category: 'pantry',     price: 75,  unit: 'pack',   stock: 50,  availability: 'available',   emoji: '🍝', description: 'Italian durum wheat pasta, 500g pack' },
  { name: 'Orange Juice',      category: 'beverages',  price: 85,  unit: 'litre',  stock: 40,  availability: 'available',   emoji: '🧃', description: 'Fresh cold-pressed orange juice, no preservatives' },
  { name: 'Green Tea',         category: 'beverages',  price: 220, unit: 'pack',   stock: 25,  availability: 'available',   emoji: '🍵', description: 'Premium organic green tea, 50 bags' },
  { name: 'Coconut Water',     category: 'beverages',  price: 60,  unit: 'piece',  stock: 0,   availability: 'unavailable', emoji: '🥥', description: 'Natural coconut water, electrolyte rich' },
];

module.exports = SEED_PRODUCTS;
