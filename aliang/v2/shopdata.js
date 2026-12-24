/* 獎品清單：家長在家長專區改過就用 S.shop，否則用預設（與現行遊戲相同的 8 項） */
var SHOP_DEFAULT = [['全家玩遊戲 30 分鐘', 20], ['多看卡通 20 分鐘', 40], ['決定今天晚餐吃什麼', 40], ['扭蛋一次', 60], ['飲料（60 元內）', 60], ['小玩具（100 元內）', 100], ['週末半日出遊，由阿兩決定去哪', 150], ['樂高或大玩具（300 元內）', 300]];
function shopList() {
  var S = Q2.S;
  if (!Array.isArray(S.shop) || !S.shop.length) return SHOP_DEFAULT.map(function (x) { return { n: x[0], c: x[1], on: true } });
  return S.shop;
}
