// Kana data. Katakana is built from hiragana (Unicode offset 0x60).
const ROWS = [
  // [group, row label, [[kana, romaji], ...]]
  ["alap", "a", [["あ","a"],["い","i"],["う","u"],["え","e"],["お","o"]]],
  ["alap", "ka", [["か","ka"],["き","ki"],["く","ku"],["け","ke"],["こ","ko"]]],
  ["alap", "sa", [["さ","sa"],["し","shi"],["す","su"],["せ","se"],["そ","so"]]],
  ["alap", "ta", [["た","ta"],["ち","chi"],["つ","tsu"],["て","te"],["と","to"]]],
  ["alap", "na", [["な","na"],["に","ni"],["ぬ","nu"],["ね","ne"],["の","no"]]],
  ["alap", "ha", [["は","ha"],["ひ","hi"],["ふ","fu"],["へ","he"],["ほ","ho"]]],
  ["alap", "ma", [["ま","ma"],["み","mi"],["む","mu"],["め","me"],["も","mo"]]],
  ["alap", "ya", [["や","ya"],["ゆ","yu"],["よ","yo"]]],
  ["alap", "ra", [["ら","ra"],["り","ri"],["る","ru"],["れ","re"],["ろ","ro"]]],
  ["alap", "wa", [["わ","wa"],["を","wo"],["ん","n"]]],
  ["ekezetes", "ga", [["が","ga"],["ぎ","gi"],["ぐ","gu"],["げ","ge"],["ご","go"]]],
  ["ekezetes", "za", [["ざ","za"],["じ","ji"],["ず","zu"],["ぜ","ze"],["ぞ","zo"]]],
  ["ekezetes", "da", [["だ","da"],["ぢ","ji"],["づ","zu"],["で","de"],["ど","do"]]],
  ["ekezetes", "ba", [["ば","ba"],["び","bi"],["ぶ","bu"],["べ","be"],["ぼ","bo"]]],
  ["ekezetes", "pa", [["ぱ","pa"],["ぴ","pi"],["ぷ","pu"],["ぺ","pe"],["ぽ","po"]]],
  ["osszetett", "kya", [["きゃ","kya"],["きゅ","kyu"],["きょ","kyo"]]],
  ["osszetett", "sha", [["しゃ","sha"],["しゅ","shu"],["しょ","sho"]]],
  ["osszetett", "cha", [["ちゃ","cha"],["ちゅ","chu"],["ちょ","cho"]]],
  ["osszetett", "nya", [["にゃ","nya"],["にゅ","nyu"],["にょ","nyo"]]],
  ["osszetett", "hya", [["ひゃ","hya"],["ひゅ","hyu"],["ひょ","hyo"]]],
  ["osszetett", "mya", [["みゃ","mya"],["みゅ","myu"],["みょ","myo"]]],
  ["osszetett", "rya", [["りゃ","rya"],["りゅ","ryu"],["りょ","ryo"]]],
  ["osszetett", "gya", [["ぎゃ","gya"],["ぎゅ","gyu"],["ぎょ","gyo"]]],
  ["osszetett", "ja", [["じゃ","ja"],["じゅ","ju"],["じょ","jo"]]],
  ["osszetett", "bya", [["びゃ","bya"],["びゅ","byu"],["びょ","byo"]]],
  ["osszetett", "pya", [["ぴゃ","pya"],["ぴゅ","pyu"],["ぴょ","pyo"]]],
];

const GROUP_NAMES = { alap: "Alap", ekezetes: "Ékezetes (゛゜)", osszetett: "Összetett (ゃゅょ)" };

function toKatakana(s) {
  return [...s].map(c => {
    const code = c.charCodeAt(0);
    return code >= 0x3041 && code <= 0x3096 ? String.fromCharCode(code + 0x60) : c;
  }).join("");
}

// Flat list of all cards: { id, script, group, row, kana, romaji }
const CARDS = [];
for (const script of ["hiragana", "katakana"]) {
  for (const [group, row, chars] of ROWS) {
    for (const [h, romaji] of chars) {
      const kana = script === "hiragana" ? h : toKatakana(h);
      CARDS.push({ id: script[0] + ":" + h, script, group, row, kana, romaji });
    }
  }
}
