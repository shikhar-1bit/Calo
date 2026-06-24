const fs = require('fs');

try {
  // Read the file
  const filePath = './src/data/foods.js';
  let fileContent = fs.readFileSync(filePath, 'utf8');

  // Extract the array part. We assume it's `export const PRELOADED_FOODS = [` followed by the array.
  // We'll replace the export statement to make it evaluatable.
  const evalCode = fileContent.replace('export const PRELOADED_FOODS =', 'var PRELOADED_FOODS =');

  // Evaluate to get the array
  eval(evalCode);

  if (!Array.isArray(PRELOADED_FOODS)) {
    throw new Error('PRELOADED_FOODS is not an array.');
  }

  const originalCount = PRELOADED_FOODS.length;
  console.log(`Original items count: ${originalCount}`);

  // Validate and filter
  const validFoods = PRELOADED_FOODS.filter(item => {
    // Check if it's an object
    if (!item || typeof item !== 'object') return false;

    // Check required string fields
    if (typeof item.id !== 'string' || item.id.trim() === '') return false;
    if (typeof item.name !== 'string' || item.name.trim() === '') return false;
    if (typeof item.default_serving_label !== 'string') return false;

    // Check required number fields
    if (typeof item.calories !== 'number' || isNaN(item.calories)) return false;
    if (typeof item.protein !== 'number' || isNaN(item.protein)) return false;
    if (typeof item.carbs !== 'number' || isNaN(item.carbs)) return false;
    if (typeof item.fat !== 'number' || isNaN(item.fat)) return false;
    if (typeof item.fiber !== 'number' || isNaN(item.fiber)) return false;
    if (typeof item.sugar !== 'number' || isNaN(item.sugar)) return false;
    if (typeof item.sodium !== 'number' || isNaN(item.sodium)) return false;
    if (typeof item.default_serving_g !== 'number' || isNaN(item.default_serving_g)) return false;

    // Check boolean field
    if (typeof item.is_custom !== 'boolean') return false;

    return true;
  });

  const validCount = validFoods.length;
  console.log(`Valid items count: ${validCount}`);
  console.log(`Removed ${originalCount - validCount} invalid items.`);

  // Reconstruct the file
  let jsCode = `/**\n * CALO — Pre-loaded Food Library\n * All nutritional values are per 100g.\n */\n\nexport const PRELOADED_FOODS = [\n`;
  for (let i = 0; i < validFoods.length; i++) {
    jsCode += `  ${JSON.stringify(validFoods[i])}${i < validFoods.length - 1 ? ',' : ''}\n`;
  }
  jsCode += `];\n`;

  fs.writeFileSync(filePath, jsCode);
  console.log('Validation and formatting complete. File updated.');

} catch (err) {
  console.error('Error during validation:', err);
}
