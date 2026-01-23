const fs = require('fs');

const htmlFilePath = './resources/menu_dump.html';
const outputFilePath = './resources/parsed_menu.json';

console.log('🚀 Starting comprehensive menu parser...\n');

const html = fs.readFileSync(htmlFilePath, 'utf8');

function extractText(html, pattern) {
    const match = html.match(pattern);
    return match ? match[1].trim() : '';
}

function decodeHTML(text) {
    return text
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, ' ');
}

const menuData = {
    restaurant: 'Presto Pasta and Pizza',
    categories: [],
    extractedAt: new Date().toISOString()
};

const menuSectionRegex = /<div class=['"]menu-item mi-\d+['"] id=['"]([^'"]+)-block['"][^>]*>([\s\S]*?)(?=<div class=['"]menu-item mi-\d+['"]|<\/body|$)/g;
let sectionMatch;

while ((sectionMatch = menuSectionRegex.exec(html)) !== null) {
    const sectionId = sectionMatch[1];
    const sectionHtml = sectionMatch[2];
    
    const categoryMatch = sectionHtml.match(/<h1[^>]*>([^<]+)<\/h1>/);
    if (!categoryMatch) continue;
    
    const categoryName = decodeHTML(categoryMatch[1].trim());
    console.log(`📂 Processing category: ${categoryName}`);
    
    const category = {
        name: categoryName,
        items: []
    };
    
    const itemRegex = /<li([^>]*)>([\s\S]*?)<\/li>/g;
    let itemMatch;
    
    while ((itemMatch = itemRegex.exec(sectionHtml)) !== null) {
        const itemAttrs = itemMatch[1];
        const itemHtml = itemMatch[2];
        
        const idMatch = itemAttrs.match(/id=['"]([^'"]+)['"]/);
        const nameMatch = itemAttrs.match(/data-item-name=['"]([^'"]+)['"]/);
        const categoryMatch = itemAttrs.match(/data-item-category=['"]([^'"]+)['"]/);
        const pluMatch = itemAttrs.match(/data-plu=['"]([^'"]*)['"]/);
        const priceMatch = itemAttrs.match(/data-price=['"]([^'"]*)['"]/);
        const classMatch = itemAttrs.match(/class=['"]([^'"]+)['"]/);
        
        if (!nameMatch || !categoryMatch) continue;
        
        const itemId = idMatch ? idMatch[1] : '';
        const itemName = decodeHTML(nameMatch[1]);
        const itemCategory = decodeHTML(categoryMatch[1]);
        const itemPlu = pluMatch ? pluMatch[1] : '';
        const itemPrice = priceMatch ? priceMatch[1] : '';
        const itemClass = classMatch ? classMatch[1] : '';
        
        const descMatch = itemHtml.match(/<div class=['"]item-description['"]>([^<]*)<\/div>/);
        const description = descMatch ? decodeHTML(descMatch[1].trim()) : '';
        
        const item = {
            id: itemId,
            name: itemName,
            category: itemCategory,
            plu: itemPlu,
            description: description,
            type: itemClass,
            prices: [],
            sizeOptions: [],
            customizations: [],
            options: [],
            allergenInfo: []
        };
        
        if (itemPrice) {
            item.prices.push({
                type: 'base',
                amount: parseFloat(itemPrice),
                currency: 'AUD'
            });
        }
        
        const modalMatch = itemHtml.match(/<div class=['"]modal modal-popup fade['"] id=['"]add-popup-[^'"]+['"][^>]*>([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>/);
        if (modalMatch) {
            const modalHtml = modalMatch[1];
            
            const sizeRadioRegex = /<input type=['"]radio['"][^>]*name=['"]menu-item-option-radio-[^'"]+['"][^>]*value=['"]([^'"]+)['"][^>]*price=['"]([^'"]+)['"][^>]*ref=['"]([^'"]+)['"][^>]*id=['"]([^'"]+)['"][^>]*plu=['"]([^'"]+)['"][^>]*>[\s\S]*?<label for=['"]([^'"]+)['"][^>]*>([^<]*?)<span[^>]*>\$([^<]+)<\/span>/g;
            let sizeMatch;
            
            while ((sizeMatch = sizeRadioRegex.exec(modalHtml)) !== null) {
                const sizeName = decodeHTML(sizeMatch[7].trim());
                if (sizeName) {
                    item.sizeOptions.push({
                        name: sizeName,
                        plu: sizeMatch[5],
                        price: parseFloat(sizeMatch[2]),
                        ref: sizeMatch[3],
                        id: sizeMatch[4],
                        value: sizeMatch[1]
                    });
                }
            }
            
            const optionSectionRegex = /<div class=['"]item-option-radio[^'"]*['"][^>]*>([\s\S]*?)(?=<\/div>\s*<\/div>|$)/;
            const optionSectionMatch = modalHtml.match(optionSectionRegex);
            
            if (optionSectionMatch) {
                const optionSectionHtml = optionSectionMatch[1];
                const groupNameMatch = optionSectionHtml.match(/<p[^>]*style[^>]*font-weight:600[^>]*>([^<]+)<\/p>/);
                const groupName = groupNameMatch ? decodeHTML(groupNameMatch[1].trim()) : 'Options';
                
                const optionGroup = {
                    groupName: groupName,
                    type: 'radio',
                    choices: []
                };
                
                const optionInputRegex = /<div class=['"]input-group-radio[^'"]*['"][^>]*>[\s\S]*?<input[^>]*type=['"]radio['"][^>]*name=['"]item-option-radio-[^'"]+['"]([^>]*)>[\s\S]*?<label for=['"]([^'"]+)['"][^>]*>([^<]*?)(?:<img|<\/label>)/g;
                let optionMatch;
                
                while ((optionMatch = optionInputRegex.exec(optionSectionHtml)) !== null) {
                    const inputAttrs = optionMatch[1];
                    const labelId = optionMatch[2];
                    const labelText = decodeHTML(optionMatch[3].trim());
                    
                    const refMatch = inputAttrs.match(/ref=['"]([^'"]+)['"]/);
                    const valueMatch = inputAttrs.match(/value=['"]([^'"]+)['"]/);
                    const checkedMatch = inputAttrs.match(/checked/);
                    
                    const priceMatch = labelText.match(/[-\s]\$(\d+(?:\.\d+)?)/);
                    const cleanName = labelText.replace(/[-\s]\$\d+(?:\.\d+)?/, '').trim();
                    
                    if (cleanName) {
                        optionGroup.choices.push({
                            name: cleanName,
                            ref: refMatch ? refMatch[1] : '',
                            value: valueMatch ? valueMatch[1] : '0',
                            additionalPrice: priceMatch ? parseFloat(priceMatch[1]) : 0,
                            isDefault: !!checkedMatch,
                            id: labelId
                        });
                    }
                }
                
                if (optionGroup.choices.length > 0) {
                    item.options.push(optionGroup);
                }
            }
            
            const checkboxRegex = /<input[^>]*type=['"]checkbox['"][^>]*(?:class=['"]([^'"]+)['"][^>]*)?id=['"]([^'"]+)['"][^>]*(?:ref=['"]([^'"]*)['"][^>]*)?(?:value=['"]([^'"]*)['"][^>]*)?(?:data-price=['"]([^'"]*)['"])?[^>]*>[\s\S]*?<label for=['"]([^'"]+)['"][^>]*>([^<]*?)(?:<|$)/g;
            let checkboxMatch;
            
            while ((checkboxMatch = checkboxRegex.exec(modalHtml)) !== null) {
                const checkboxClass = checkboxMatch[1] || '';
                const checkboxId = checkboxMatch[2];
                const ref = checkboxMatch[3] || checkboxMatch[4] || '';
                const dataPrice = checkboxMatch[5];
                const labelText = decodeHTML(checkboxMatch[7].trim());
                
                if (checkboxId.includes('upsell')) continue;
                
                const priceMatch = labelText.match(/\$(\d+(?:\.\d+)?)/);
                const price = dataPrice ? parseFloat(dataPrice) : (priceMatch ? parseFloat(priceMatch[1]) : 0);
                const name = labelText.replace(/\$\d+(?:\.\d+)?/, '').trim();
                
                if (name) {
                    let type = 'extra';
                    if (checkboxClass.includes('topping')) type = 'topping';
                    else if (checkboxClass.includes('condiment')) type = 'condiment';
                    
                    item.customizations.push({
                        type: type,
                        name: name,
                        price: price,
                        ref: ref,
                        id: checkboxId
                    });
                }
            }
        }
        
        const upsellRegex = /<label for=['"]upsell-item-[^'"]+['"] class=['"]upsell-item['"]>[\s\S]*?<h5><b>([^<]+)<\/b><\/h5>[\s\S]*?<p>([^<]*)<\/p>[\s\S]*?<h5[^>]*><b>\$([^<]+)<\/b><\/h5>[\s\S]*?data-plu=['"]([^'"]+)['"][\s\S]*?data-price=['"]([^'"]+)['"][\s\S]*?<\/label>/g;
        let upsellMatch;
        
        while ((upsellMatch = upsellRegex.exec(itemHtml)) !== null) {
            if (!item.upsellItems) item.upsellItems = [];
            item.upsellItems.push({
                name: decodeHTML(upsellMatch[1].trim()),
                description: decodeHTML(upsellMatch[2].trim()),
                price: parseFloat(upsellMatch[3]),
                plu: upsellMatch[4]
            });
        }
        
        if (item.prices.length === 0 && item.sizeOptions.length === 0) {
            const priceMatch = itemHtml.match(/<div class=['"]item-price[^'"]*['"]>[\s\S]*?\$(\d+(?:\.\d+)?)<\/div>/);
            if (priceMatch) {
                item.prices.push({
                    type: 'base',
                    amount: parseFloat(priceMatch[1]),
                    currency: 'AUD'
                });
            }
        }
        
        category.items.push(item);
    }
    
    if (category.items.length > 0) {
        console.log(`   ✓ Found ${category.items.length} items`);
        menuData.categories.push(category);
    }
}

const jsonOutput = JSON.stringify(menuData, null, 2);
fs.writeFileSync(outputFilePath, jsonOutput, 'utf8');

console.log(`\n✅ Menu parsing complete!`);
console.log(`📊 Total categories: ${menuData.categories.length}`);
console.log(`📋 Total items: ${menuData.categories.reduce((sum, cat) => sum + cat.items.length, 0)}`);
console.log(`💾 Output saved to: ${outputFilePath}`);

const stats = {
    totalCategories: menuData.categories.length,
    totalItems: 0,
    itemsWithSizes: 0,
    itemsWithOptions: 0,
    itemsWithCustomizations: 0,
    itemsWithUpsells: 0,
    totalSizeOptions: 0,
    totalOptions: 0,
    totalCustomizations: 0
};

menuData.categories.forEach(cat => {
    stats.totalItems += cat.items.length;
    cat.items.forEach(item => {
        if (item.sizeOptions.length > 0) {
            stats.itemsWithSizes++;
            stats.totalSizeOptions += item.sizeOptions.length;
        }
        if (item.options.length > 0) {
            stats.itemsWithOptions++;
            item.options.forEach(opt => stats.totalOptions += opt.choices.length);
        }
        if (item.customizations.length > 0) {
            stats.itemsWithCustomizations++;
            stats.totalCustomizations += item.customizations.length;
        }
        if (item.upsellItems && item.upsellItems.length > 0) {
            stats.itemsWithUpsells++;
        }
    });
});

console.log('\n📈 Detailed Statistics:');
console.log(`   Items with size options: ${stats.itemsWithSizes} (${stats.totalSizeOptions} total sizes)`);
console.log(`   Items with options: ${stats.itemsWithOptions} (${stats.totalOptions} total option choices)`);
console.log(`   Items with customizations: ${stats.itemsWithCustomizations} (${stats.totalCustomizations} total customizations)`);
console.log(`   Items with upsells: ${stats.itemsWithUpsells}`);

console.log('\n📋 Categories found:');
menuData.categories.forEach(cat => {
    console.log(`   - ${cat.name}: ${cat.items.length} items`);
});
