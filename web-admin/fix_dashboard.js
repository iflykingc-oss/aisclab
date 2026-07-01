const fs = require("fs");
const p = "C:\\ai-material-manager-web\\web-admin\\src\\views\\dashboard\\index.vue";
let c = fs.readFileSync(p, "utf8");

// Fix trend chart condition
c = c.replace(
  /v-if="trends\?\.days\?\.length"/g,
  'v-if="trends?.days?.length && !allZero(trends?.materialUsage)"'
);

// Fix category chart condition  
c = c.replace(
  /v-if="categories\.length" ref="categoryChartRef"/g,
  'v-if="categories.length && !allZero(categories.map(c => c.value))" ref="categoryChartRef"'
);

fs.writeFileSync(p, c);
console.log("dashboard template fixed");
