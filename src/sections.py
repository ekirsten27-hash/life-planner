# (night colour, day colour) per section
PAL = {
 "today":("#5fe0d6","#0d7a73"), "medical":("#5fe3a6","#14774a"), "emergency":("#ff8a80","#b3261e"),
 "calendar":("#8ab8ff","#2b5db3"), "tasks":("#a6e07c","#3b7a26"), "lienke":("#ff94cc","#b0357a"),
 "zubi":("#f6bd6a","#95601a"), "money":("#ffd65c","#876800"), "car":("#ff9f73","#a6481e"),
 "cooking":("#ffab57","#ad540c"), "documents":("#bca8ff","#5b45b0"), "passwords":("#86e4ff","#1c6a8c"), "week":("#d6a0ff","#7a3bb0"), "sell":("#e8ae9f","#9c4f55"), "move":("#d4e86a","#5f6e0c"), "mind":("#9d8cff","#4a3aa8"), "news":("#7cc4ff","#1f5f99"), "focus":("#b5e8a0","#38702a"), "vision":("#f2b8e6","#8a3a7c"), "critters":("#e6c9a8","#7a5a34"),
}
def css():
    light = "\n".join(f':root[data-sec="{k}"]{{--sec:{d};--sec-n:{n}}} .c-{k}{{--c:{d};--c-n:{n}}}' for k,(n,d) in PAL.items())
    dark_rules = "\n".join(f':root[data-sec="{k}"]{{--sec:{n}}} .c-{k}{{--c:{n}}}' for k,(n,d) in PAL.items())
    dark_rules_media = "\n".join(f':root:not([data-theme="light"])[data-sec="{k}"]{{--sec:{n}}} :root:not([data-theme="light"]) .c-{k}{{--c:{n}}}' for k,(n,d) in PAL.items())
    dark_rules_attr = "\n".join(f':root[data-theme="dark"][data-sec="{k}"]{{--sec:{n}}} :root[data-theme="dark"] .c-{k}{{--c:{n}}}' for k,(n,d) in PAL.items())
    return light + "\n@media (prefers-color-scheme: dark){\n" + dark_rules_media + "\n}\n" + dark_rules_attr + "\n"
