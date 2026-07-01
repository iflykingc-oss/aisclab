Tab Optimization Fixes

1. Replace ALL hyphens (-) used as separators in route titles with middle dot (·). e.g. 素材-素材列表 → 素材 · 素材列表. Use unicode · for the middle dot character.

2. The module prefix should ONLY appear in tab labels, NOT in sidebar menu items. Check how multiTags.ts or lay-tag reads titles. If route.meta.title is used for both, create a separate tabLabel field or split the title in the tab component. Sidebar menu should show just the function name (素材列表), while tab shows module + function (素材 · 素材列表).

3. Make the active tab left border more visible. Currently selected tab background covers the border. Either use box-shadow inset, or move the 3px colored border to the top edge for active tabs, or increase contrast.

After fixes: run vue-tsc --noEmit and pnpm build, then deploy to cloudbase hosting:deploy dist

Only change the title format and tab styling. No other code changes.