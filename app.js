'use strict';

/* ===== 全局错误处理 ===== */
window.onerror = function(msg, url, line, col, error) {
  console.error('[Global Error]', msg, 'at', url + ':' + line + ':' + col, error);
  if (typeof showToast === 'function') showToast('发生意外错误，请刷新页面重试', 'danger');
};
window.addEventListener('unhandledrejection', function(e) {
  console.error('[Unhandled Promise]', e.reason);
  if (typeof showToast === 'function') showToast('请求处理失败', 'danger');
});

/* ===== 通用工具函数 ===== */
function debounce(fn, ms) {
  var timer = null;
  return function() {
    var args = arguments;
    var ctx = this;
    clearTimeout(timer);
    timer = setTimeout(function() { fn.apply(ctx, args); }, ms);
  };
}

var vocabularyData = {
  "beginner": [
    {
      "word": "apple",
      "phonetic": "/ˈæp.əl/",
      "meaning": "苹果",
      "example": "I eat an apple every day."
    },
    {
      "word": "book",
      "phonetic": "/bʊk/",
      "meaning": "书",
      "example": "She is reading a book."
    },
    {
      "word": "cat",
      "phonetic": "/kæt/",
      "meaning": "猫",
      "example": "The cat is sleeping on the sofa."
    },
    {
      "word": "dog",
      "phonetic": "/dɒɡ/",
      "meaning": "狗",
      "example": "I have a pet dog named Max."
    },
    {
      "word": "house",
      "phonetic": "/haʊs/",
      "meaning": "房子",
      "example": "They live in a big house."
    },
    {
      "word": "water",
      "phonetic": "/ˈwɔː.tər/",
      "meaning": "水",
      "example": "Please drink some water."
    },
    {
      "word": "food",
      "phonetic": "/fuːd/",
      "meaning": "食物",
      "example": "We need to buy some food."
    },
    {
      "word": "school",
      "phonetic": "/skuːl/",
      "meaning": "学校",
      "example": "The children walk to school every morning."
    },
    {
      "word": "teacher",
      "phonetic": "/ˈtiː.tʃər/",
      "meaning": "老师",
      "example": "My teacher is very kind and patient."
    },
    {
      "word": "student",
      "phonetic": "/ˈstjuː.dənt/",
      "meaning": "学生",
      "example": "He is a good student in our class."
    },
    {
      "word": "friend",
      "phonetic": "/frend/",
      "meaning": "朋友",
      "example": "She is my best friend since childhood."
    },
    {
      "word": "family",
      "phonetic": "/ˈfæm.əl.i/",
      "meaning": "家庭",
      "example": "I love my family very much."
    },
    {
      "word": "mother",
      "phonetic": "/ˈmʌð.ər/",
      "meaning": "母亲",
      "example": "My mother cooks delicious meals."
    },
    {
      "word": "father",
      "phonetic": "/ˈfɑː.ðər/",
      "meaning": "父亲",
      "example": "My father works in a hospital."
    },
    {
      "word": "brother",
      "phonetic": "/ˈbrʌð.ər/",
      "meaning": "兄弟",
      "example": "My brother is two years older than me."
    },
    {
      "word": "sister",
      "phonetic": "/ˈsɪs.tər/",
      "meaning": "姐妹",
      "example": "I have one sister and one brother."
    },
    {
      "word": "child",
      "phonetic": "/tʃaɪld/",
      "meaning": "孩子",
      "example": "The child is playing in the park."
    },
    {
      "word": "woman",
      "phonetic": "/ˈwʊm.ən/",
      "meaning": "女人",
      "example": "A woman is waiting at the bus stop."
    },
    {
      "word": "man",
      "phonetic": "/mæn/",
      "meaning": "男人",
      "example": "The man is reading a newspaper."
    },
    {
      "word": "girl",
      "phonetic": "/ɡɜːl/",
      "meaning": "女孩",
      "example": "The little girl has a red dress."
    },
    {
      "word": "boy",
      "phonetic": "/bɔɪ/",
      "meaning": "男孩",
      "example": "The boy likes to play football."
    },
    {
      "word": "morning",
      "phonetic": "/ˈmɔː.nɪŋ/",
      "meaning": "早晨",
      "example": "Good morning! How are you today?"
    },
    {
      "word": "evening",
      "phonetic": "/ˈiːv.nɪŋ/",
      "meaning": "傍晚",
      "example": "We watch TV in the evening."
    },
    {
      "word": "night",
      "phonetic": "/naɪt/",
      "meaning": "夜晚",
      "example": "Good night! Sleep well."
    },
    {
      "word": "today",
      "phonetic": "/təˈdeɪ/",
      "meaning": "今天",
      "example": "Today is a beautiful sunny day."
    },
    {
      "word": "happy",
      "phonetic": "/ˈhæp.i/",
      "meaning": "快乐的",
      "example": "I feel very happy today."
    },
    {
      "word": "sad",
      "phonetic": "/sæd/",
      "meaning": "悲伤的",
      "example": "She looks sad and lonely."
    },
    {
      "word": "big",
      "phonetic": "/bɪɡ/",
      "meaning": "大的",
      "example": "The elephant is a very big animal."
    },
    {
      "word": "small",
      "phonetic": "/smɔːl/",
      "meaning": "小的",
      "example": "The mouse is a small animal."
    },
    {
      "word": "good",
      "phonetic": "/ɡʊd/",
      "meaning": "好的",
      "example": "This is a very good idea."
    },
    {
      "word": "bad",
      "phonetic": "/bæd/",
      "meaning": "坏的",
      "example": "The weather was bad yesterday."
    },
    {
      "word": "new",
      "phonetic": "/njuː/",
      "meaning": "新的",
      "example": "I bought a new car last week."
    },
    {
      "word": "old",
      "phonetic": "/əʊld/",
      "meaning": "旧的；老的",
      "example": "This is an old building from 1900."
    },
    {
      "word": "long",
      "phonetic": "/lɒŋ/",
      "meaning": "长的",
      "example": "The river is very long and wide."
    },
    {
      "word": "short",
      "phonetic": "/ʃɔːt/",
      "meaning": "短的",
      "example": "She has short brown hair."
    },
    {
      "word": "fast",
      "phonetic": "/fɑːst/",
      "meaning": "快的",
      "example": "The rabbit runs very fast."
    },
    {
      "word": "slow",
      "phonetic": "/sləʊ/",
      "meaning": "慢的",
      "example": "The turtle walks very slowly."
    },
    {
      "word": "hot",
      "phonetic": "/hɒt/",
      "meaning": "热的",
      "example": "The soup is very hot."
    },
    {
      "word": "cold",
      "phonetic": "/kəʊld/",
      "meaning": "冷的",
      "example": "It is cold outside in winter."
    },
    {
      "word": "eat",
      "phonetic": "/iːt/",
      "meaning": "吃",
      "example": "We eat breakfast at seven o'clock."
    },
    {
      "word": "drink",
      "phonetic": "/drɪŋk/",
      "meaning": "喝",
      "example": "I drink coffee every morning."
    },
    {
      "word": "walk",
      "phonetic": "/wɔːk/",
      "meaning": "走路",
      "example": "I walk to work every day."
    },
    {
      "word": "run",
      "phonetic": "/rʌn/",
      "meaning": "跑",
      "example": "The children run in the playground."
    },
    {
      "word": "sleep",
      "phonetic": "/sliːp/",
      "meaning": "睡觉",
      "example": "I usually sleep eight hours a night."
    },
    {
      "word": "read",
      "phonetic": "/riːd/",
      "meaning": "阅读",
      "example": "I like to read books before bed."
    },
    {
      "word": "write",
      "phonetic": "/raɪt/",
      "meaning": "写",
      "example": "Please write your name on the paper."
    },
    {
      "word": "speak",
      "phonetic": "/spiːk/",
      "meaning": "说",
      "example": "She can speak three languages."
    },
    {
      "word": "listen",
      "phonetic": "/ˈlɪs.ən/",
      "meaning": "听",
      "example": "Please listen carefully to the teacher."
    },
    {
      "word": "play",
      "phonetic": "/pleɪ/",
      "meaning": "玩",
      "example": "The kids play in the garden after school."
    },
    {
      "word": "work",
      "phonetic": "/wɜːk/",
      "meaning": "工作",
      "example": "My parents work very hard every day."
    },    {
      "word": "red",
      "phonetic": "/red/",
      "meaning": "红色的",
      "example": "She wore a beautiful red dress to the party."
    },
    {
      "word": "blue",
      "phonetic": "/bluː/",
      "meaning": "蓝色的",
      "example": "The sky is blue and clear today."
    },
    {
      "word": "green",
      "phonetic": "/ɡriːn/",
      "meaning": "绿色的",
      "example": "The grass is green in spring."
    },
    {
      "word": "yellow",
      "phonetic": "/ˈjel.əʊ/",
      "meaning": "黄色的",
      "example": "The sunflower has bright yellow petals."
    },
    {
      "word": "orange",
      "phonetic": "/ˈɒr.ɪndʒ/",
      "meaning": "橙色的；橙子",
      "example": "I like to drink fresh orange juice for breakfast."
    },
    {
      "word": "purple",
      "phonetic": "/ˈpɜː.pəl/",
      "meaning": "紫色的",
      "example": "She bought a purple notebook at the store."
    },
    {
      "word": "pink",
      "phonetic": "/pɪŋk/",
      "meaning": "粉红色的",
      "example": "The little girl loves her pink teddy bear."
    },
    {
      "word": "black",
      "phonetic": "/blæk/",
      "meaning": "黑色的",
      "example": "He is wearing a black jacket today."
    },
    {
      "word": "white",
      "phonetic": "/waɪt/",
      "meaning": "白色的",
      "example": "The snow on the ground looks white and clean."
    },
    {
      "word": "brown",
      "phonetic": "/braʊn/",
      "meaning": "棕色的",
      "example": "The dog has soft brown fur."
    },
    {
      "word": "gray",
      "phonetic": "/ɡreɪ/",
      "meaning": "灰色的",
      "example": "The sky turned gray before it started raining."
    },
    {
      "word": "head",
      "phonetic": "/hed/",
      "meaning": "头",
      "example": "Please put on your hat to keep your head warm."
    },
    {
      "word": "hand",
      "phonetic": "/hænd/",
      "meaning": "手",
      "example": "She held the baby in her hands carefully."
    },
    {
      "word": "foot",
      "phonetic": "/fʊt/",
      "meaning": "脚",
      "example": "My feet hurt after walking all day."
    },
    {
      "word": "eye",
      "phonetic": "/aɪ/",
      "meaning": "眼睛",
      "example": "She has big brown eyes."
    },
    {
      "word": "ear",
      "phonetic": "/ɪə(r)/",
      "meaning": "耳朵",
      "example": "The rabbit has long ears."
    },
    {
      "word": "nose",
      "phonetic": "/nəʊz/",
      "meaning": "鼻子",
      "example": "The dog has a very sensitive nose."
    },
    {
      "word": "mouth",
      "phonetic": "/maʊθ/",
      "meaning": "嘴巴",
      "example": "Please close your mouth when you chew food."
    },
    {
      "word": "arm",
      "phonetic": "/ɑːm/",
      "meaning": "手臂",
      "example": "He broke his arm playing basketball."
    },
    {
      "word": "leg",
      "phonetic": "/leɡ/",
      "meaning": "腿",
      "example": "She runs fast because she has strong legs."
    },
    {
      "word": "hair",
      "phonetic": "/heə(r)/",
      "meaning": "头发",
      "example": "She has long black hair."
    },
    {
      "word": "face",
      "phonetic": "/feɪs/",
      "meaning": "脸",
      "example": "He washed his face with cold water."
    },
    {
      "word": "tooth",
      "phonetic": "/tuːθ/",
      "meaning": "牙齿",
      "example": "You should brush your teeth twice a day."
    },
    {
      "word": "shirt",
      "phonetic": "/ʃɜːt/",
      "meaning": "衬衫",
      "example": "He put on a clean white shirt for the interview."
    },
    {
      "word": "shoes",
      "phonetic": "/ʃuːz/",
      "meaning": "鞋子",
      "example": "I need to buy new shoes for school."
    },
    {
      "word": "hat",
      "phonetic": "/hæt/",
      "meaning": "帽子",
      "example": "Wear a hat when you go outside in the sun."
    },
    {
      "word": "pants",
      "phonetic": "/pænts/",
      "meaning": "裤子",
      "example": "These pants are too long for me."
    },
    {
      "word": "skirt",
      "phonetic": "/skɜːt/",
      "meaning": "裙子",
      "example": "She wore a blue skirt to the party."
    },
    {
      "word": "socks",
      "phonetic": "/sɒks/",
      "meaning": "袜子",
      "example": "Don't forget to put on your socks."
    },
    {
      "word": "jacket",
      "phonetic": "/ˈdʒæk.ɪt/",
      "meaning": "夹克",
      "example": "Take your jacket because it is cold outside."
    },
    {
      "word": "coat",
      "phonetic": "/kəʊt/",
      "meaning": "外套",
      "example": "She hung her coat on the hook by the door."
    },
    {
      "word": "dress",
      "phonetic": "/dres/",
      "meaning": "连衣裙",
      "example": "The princess wore a beautiful pink dress."
    },
    {
      "word": "sunny",
      "phonetic": "/ˈsʌn.i/",
      "meaning": "晴朗的",
      "example": "It is a sunny day perfect for a picnic."
    },
    {
      "word": "rainy",
      "phonetic": "/ˈreɪ.ni/",
      "meaning": "下雨的",
      "example": "It was rainy yesterday so we stayed inside."
    },
    {
      "word": "cloudy",
      "phonetic": "/ˈklaʊd.i/",
      "meaning": "多云的",
      "example": "The sky is cloudy and it might rain soon."
    },
    {
      "word": "windy",
      "phonetic": "/ˈwɪn.di/",
      "meaning": "有风的",
      "example": "It is too windy to fly a kite today."
    },
    {
      "word": "snowy",
      "phonetic": "/ˈsnəʊ.i/",
      "meaning": "下雪的",
      "example": "Children love playing in snowy weather."
    },
    {
      "word": "banana",
      "phonetic": "/bəˈnɑː.nə/",
      "meaning": "香蕉",
      "example": "I eat a banana every morning for breakfast."
    },
    {
      "word": "bread",
      "phonetic": "/bred/",
      "meaning": "面包",
      "example": "Would you like some bread with your soup?"
    },
    {
      "word": "rice",
      "phonetic": "/raɪs/",
      "meaning": "米饭",
      "example": "We eat rice almost every day in my country."
    },
    {
      "word": "egg",
      "phonetic": "/eɡ/",
      "meaning": "鸡蛋",
      "example": "She cooked two eggs for breakfast."
    },
    {
      "word": "milk",
      "phonetic": "/mɪlk/",
      "meaning": "牛奶",
      "example": "Children need to drink milk to grow strong."
    },
    {
      "word": "chicken",
      "phonetic": "/ˈtʃɪk.ɪn/",
      "meaning": "鸡肉；鸡",
      "example": "We had fried chicken for dinner last night."
    },
    {
      "word": "fish",
      "phonetic": "/fɪʃ/",
      "meaning": "鱼",
      "example": "Fresh fish tastes delicious when cooked properly."
    },
    {
      "word": "meat",
      "phonetic": "/miːt/",
      "meaning": "肉",
      "example": "Do not eat too much red meat for your health."
    },
    {
      "word": "vegetable",
      "phonetic": "/ˈvedʒ.tə.bəl/",
      "meaning": "蔬菜",
      "example": "You should eat more vegetables every day."
    },
    {
      "word": "fruit",
      "phonetic": "/fruːt/",
      "meaning": "水果",
      "example": "Eating fruit is good for your health."
    },
    {
      "word": "candy",
      "phonetic": "/ˈkæn.di/",
      "meaning": "糖果",
      "example": "The children were excited about the candy."
    },
    {
      "word": "cake",
      "phonetic": "/keɪk/",
      "meaning": "蛋糕",
      "example": "We had a birthday cake with candles on it."
    },
    {
      "word": "coffee",
      "phonetic": "/ˈkɒf.i/",
      "meaning": "咖啡",
      "example": "I drink a cup of coffee every morning."
    },
    {
      "word": "tea",
      "phonetic": "/tiː/",
      "meaning": "茶",
      "example": "Would you like a cup of hot tea?"
    },
    {
      "word": "juice",
      "phonetic": "/dʒuːs/",
      "meaning": "果汁",
      "example": "Orange juice is my favorite breakfast drink."
    },
    {
      "word": "jump",
      "phonetic": "/dʒʌmp/",
      "meaning": "跳",
      "example": "The cat can jump very high."
    },
    {
      "word": "swim",
      "phonetic": "/swɪm/",
      "meaning": "游泳",
      "example": "We like to swim in the pool during summer."
    },
    {
      "word": "sing",
      "phonetic": "/sɪŋ/",
      "meaning": "唱歌",
      "example": "She likes to sing songs in the shower."
    },
    {
      "word": "dance",
      "phonetic": "/dɑːns/",
      "meaning": "跳舞",
      "example": "They danced together at the wedding party."
    },
    {
      "word": "cook",
      "phonetic": "/kʊk/",
      "meaning": "做饭",
      "example": "My father likes to cook dinner on weekends."
    },
    {
      "word": "clean",
      "phonetic": "/kliːn/",
      "meaning": "打扫；干净的",
      "example": "Please clean your room before guests arrive."
    },
    {
      "word": "open",
      "phonetic": "/ˈəʊ.pən/",
      "meaning": "打开",
      "example": "Can you open the window? It is hot in here."
    },
    {
      "word": "close",
      "phonetic": "/kləʊz/",
      "meaning": "关闭",
      "example": "Please close the door when you leave."
    },
    {
      "word": "help",
      "phonetic": "/help/",
      "meaning": "帮助",
      "example": "Can you help me carry these bags?"
    },
    {
      "word": "learn",
      "phonetic": "/lɜːn/",
      "meaning": "学习",
      "example": "I want to learn how to play the guitar."
    },
    {
      "word": "teach",
      "phonetic": "/tiːtʃ/",
      "meaning": "教",
      "example": "She teaches English at a local school."
    },
    {
      "word": "think",
      "phonetic": "/θɪŋk/",
      "meaning": "思考；认为",
      "example": "I think this is the right answer."
    },
    {
      "word": "watch",
      "phonetic": "/wɒtʃ/",
      "meaning": "观看",
      "example": "We watch a movie together every Friday night."
    },
    {
      "word": "buy",
      "phonetic": "/baɪ/",
      "meaning": "买",
      "example": "I want to buy a new computer."
    },
    {
      "word": "sell",
      "phonetic": "/sel/",
      "meaning": "卖",
      "example": "They sell fresh bread at that bakery."
    },
    {
      "word": "drive",
      "phonetic": "/draɪv/",
      "meaning": "开车",
      "example": "My brother drives to work every morning."
    },
    {
      "word": "fly",
      "phonetic": "/flaɪ/",
      "meaning": "飞",
      "example": "Birds can fly high in the sky."
    },
    {
      "word": "beautiful",
      "phonetic": "/ˈbjuː.tɪ.fəl/",
      "meaning": "美丽的",
      "example": "The garden looks beautiful in spring."
    },
    {
      "word": "ugly",
      "phonetic": "/ˈʌɡ.li/",
      "meaning": "丑陋的",
      "example": "Do not say that building is ugly; it has character."
    },
    {
      "word": "easy",
      "phonetic": "/ˈiː.zi/",
      "meaning": "容易的",
      "example": "This math problem is very easy to solve."
    },
    {
      "word": "difficult",
      "phonetic": "/ˈdɪf.ɪ.kəlt/",
      "meaning": "困难的",
      "example": "Learning Chinese is difficult but rewarding."
    },
    {
      "word": "young",
      "phonetic": "/jʌŋ/",
      "meaning": "年轻的",
      "example": "She is too young to drive a car."
    },
    {
      "word": "tall",
      "phonetic": "/tɔːl/",
      "meaning": "高的",
      "example": "The basketball player is very tall."
    },
    {
      "word": "thin",
      "phonetic": "/θɪn/",
      "meaning": "瘦的；薄的",
      "example": "She is thin and athletic from running every day."
    },
    {
      "word": "fat",
      "phonetic": "/fæt/",
      "meaning": "胖的",
      "example": "The cat became fat from eating too much food."
    },
    {
      "word": "heavy",
      "phonetic": "/ˈhev.i/",
      "meaning": "重的",
      "example": "This box is too heavy for me to lift alone."
    },
    {
      "word": "light",
      "phonetic": "/laɪt/",
      "meaning": "轻的；灯",
      "example": "This bag is light enough to carry easily."
    },
    {
      "word": "cheap",
      "phonetic": "/tʃiːp/",
      "meaning": "便宜的",
      "example": "These shoes are very cheap at the market."
    },
    {
      "word": "expensive",
      "phonetic": "/ɪkˈspen.sɪv/",
      "meaning": "昂贵的",
      "example": "That car is too expensive for me to buy."
    },
    {
      "word": "quiet",
      "phonetic": "/ˈkwaɪ.ət/",
      "meaning": "安静的",
      "example": "The library is a quiet place to study."
    },
    {
      "word": "loud",
      "phonetic": "/laʊd/",
      "meaning": "大声的",
      "example": "The music is too loud; please turn it down."
    },
    {
      "word": "strong",
      "phonetic": "/strɒŋ/",
      "meaning": "强壮的",
      "example": "He is strong enough to lift heavy weights."
    },
    {
      "word": "weak",
      "phonetic": "/wiːk/",
      "meaning": "虚弱的",
      "example": "She felt weak after being sick for a week."
    },
    {
      "word": "rich",
      "phonetic": "/rɪtʃ/",
      "meaning": "富有的",
      "example": "The rich man donated money to build a school."
    },
    {
      "word": "poor",
      "phonetic": "/pɔː(r)/",
      "meaning": "贫穷的",
      "example": "The poor family needed help from their neighbors."
    }
  ],
  "intermediate": [
    {
      "word": "achieve",
      "phonetic": "/əˈtʃiːv/",
      "meaning": "达成；实现",
      "example": "She achieved her goal of running a marathon."
    },
    {
      "word": "behavior",
      "phonetic": "/bɪˈheɪ.vjər/",
      "meaning": "行为",
      "example": "His behavior at the meeting was very professional."
    },
    {
      "word": "challenge",
      "phonetic": "/ˈtʃæl.ɪndʒ/",
      "meaning": "挑战",
      "example": "Learning a new language is a great challenge."
    },
    {
      "word": "decision",
      "phonetic": "/dɪˈsɪʒ.ən/",
      "meaning": "决定",
      "example": "We need to make a decision by tomorrow."
    },
    {
      "word": "environment",
      "phonetic": "/ɪnˈvaɪ.rən.mənt/",
      "meaning": "环境",
      "example": "We must protect the environment for future generations."
    },
    {
      "word": "frequency",
      "phonetic": "/ˈfriː.kwən.si/",
      "meaning": "频率",
      "example": "The frequency of earthquakes has increased recently."
    },
    {
      "word": "government",
      "phonetic": "/ˈɡʌv.ən.mənt/",
      "meaning": "政府",
      "example": "The government announced new policies today."
    },
    {
      "word": "knowledge",
      "phonetic": "/ˈnɒl.ɪdʒ/",
      "meaning": "知识",
      "example": "Knowledge is power in the modern world."
    },
    {
      "word": "opportunity",
      "phonetic": "/ˌɒp.əˈtʃuː.nə.ti/",
      "meaning": "机会",
      "example": "This is a great opportunity to learn new skills."
    },
    {
      "word": "perspective",
      "phonetic": "/pəˈspek.tɪv/",
      "meaning": "视角；观点",
      "example": "Try to see things from a different perspective."
    },
    {
      "word": "research",
      "phonetic": "/rɪˈsɜːtʃ/",
      "meaning": "研究",
      "example": "The research shows that exercise improves mental health."
    },
    {
      "word": "strategy",
      "phonetic": "/ˈstræt.ə.dʒi/",
      "meaning": "策略",
      "example": "We need a new marketing strategy for the product."
    },
    {
      "word": "technology",
      "phonetic": "/tekˈnɒl.ə.dʒi/",
      "meaning": "技术",
      "example": "Technology has changed the way we communicate."
    },
    {
      "word": "advantage",
      "phonetic": "/ədˈvɑːn.tɪdʒ/",
      "meaning": "优势",
      "example": "Knowing multiple languages is a great advantage."
    },
    {
      "word": "aware",
      "phonetic": "/əˈweər/",
      "meaning": "意识到的",
      "example": "Are you aware of the risks involved?"
    },
    {
      "word": "benefit",
      "phonetic": "/ˈben.ɪ.fɪt/",
      "meaning": "好处；利益",
      "example": "Regular exercise has many health benefits."
    },
    {
      "word": "concern",
      "phonetic": "/kənˈsɜːn/",
      "meaning": "担忧；关心",
      "example": "There is growing concern about climate change."
    },
    {
      "word": "determine",
      "phonetic": "/dɪˈtɜː.mɪn/",
      "meaning": "决定；确定",
      "example": "We need to determine the cause of the problem."
    },
    {
      "word": "establish",
      "phonetic": "/ɪˈstæb.lɪʃ/",
      "meaning": "建立",
      "example": "The company was established in 1995."
    },
    {
      "word": "indicate",
      "phonetic": "/ˈɪn.dɪ.keɪt/",
      "meaning": "表明；指示",
      "example": "The data indicates a significant improvement."
    },
    {
      "word": "obtain",
      "phonetic": "/əbˈteɪn/",
      "meaning": "获得",
      "example": "She obtained a scholarship to study abroad."
    },
    {
      "word": "participate",
      "phonetic": "/pɑːˈtɪs.ɪ.peɪt/",
      "meaning": "参加",
      "example": "Everyone is encouraged to participate in the discussion."
    },
    {
      "word": "recognize",
      "phonetic": "/ˈrek.əɡ.naɪz/",
      "meaning": "认出；承认",
      "example": "I immediately recognized her voice on the phone."
    },
    {
      "word": "significant",
      "phonetic": "/sɪɡˈnɪf.ɪ.kənt/",
      "meaning": "重要的；显著的",
      "example": "There has been a significant increase in sales."
    },
    {
      "word": "appropriate",
      "phonetic": "/əˈprəʊ.pri.ət/",
      "meaning": "合适的",
      "example": "Please wear appropriate clothing for the event."
    },
    {
      "word": "consequence",
      "phonetic": "/ˈkɒn.sɪ.kwəns/",
      "meaning": "后果",
      "example": "Every action has consequences."
    },
    {
      "word": "circumstance",
      "phonetic": "/ˈsɜː.kəm.stɑːns/",
      "meaning": "情况；环境",
      "example": "Under no circumstance should you share your password."
    },
    {
      "word": "demonstrate",
      "phonetic": "/ˈdem.ən.streɪt/",
      "meaning": "展示；证明",
      "example": "The experiment demonstrates the effect of gravity."
    },
    {
      "word": "emphasize",
      "phonetic": "/ˈem.fə.saɪz/",
      "meaning": "强调",
      "example": "I want to emphasize the importance of teamwork."
    },
    {
      "word": "fundamental",
      "phonetic": "/ˌfʌn.dəˈmen.təl/",
      "meaning": "基本的；根本的",
      "example": "Reading is a fundamental skill for learning."
    },
    {
      "word": "guarantee",
      "phonetic": "/ˌɡær.ənˈtiː/",
      "meaning": "保证",
      "example": "We guarantee the quality of our products."
    },
    {
      "word": "investigate",
      "phonetic": "/ɪnˈves.tɪ.ɡeɪt/",
      "meaning": "调查",
      "example": "The police are investigating the crime."
    },
    {
      "word": "maintain",
      "phonetic": "/meɪnˈteɪn/",
      "meaning": "维持；保持",
      "example": "It is important to maintain a healthy lifestyle."
    },
    {
      "word": "negotiate",
      "phonetic": "/nɪˈɡəʊ.ʃi.eɪt/",
      "meaning": "谈判；协商",
      "example": "The two sides agreed to negotiate a peace deal."
    },
    {
      "word": "phenomenon",
      "phonetic": "/fɪˈnɒm.ɪ.nən/",
      "meaning": "现象",
      "example": "The Northern Lights are a beautiful natural phenomenon."
    },
    {
      "word": "recommend",
      "phonetic": "/ˌrek.əˈmend/",
      "meaning": "推荐",
      "example": "I recommend this book to anyone interested in history."
    },
    {
      "word": "sufficient",
      "phonetic": "/səˈfɪʃ.ənt/",
      "meaning": "足够的",
      "example": "We have sufficient evidence to proceed with the case."
    },
    {
      "word": "thorough",
      "phonetic": "/ˈθʌr.ə/",
      "meaning": "彻底的；全面的",
      "example": "The police conducted a thorough investigation."
    },
    {
      "word": "ultimately",
      "phonetic": "/ˈʌl.tɪ.mət.li/",
      "meaning": "最终",
      "example": "Ultimately, the decision is yours to make."
    },
    {
      "word": "voluntary",
      "phonetic": "/ˈvɒl.ən.tər.i/",
      "meaning": "自愿的",
      "example": "Participation in the program is completely voluntary."
    },
    {
      "word": "anticipate",
      "phonetic": "/ænˈtɪs.ɪ.peɪt/",
      "meaning": "预期；期望",
      "example": "We anticipate that sales will increase next quarter."
    },
    {
      "word": "collaborate",
      "phonetic": "/kəˈlæb.ə.reɪt/",
      "meaning": "合作",
      "example": "The two companies decided to collaborate on the project."
    },
    {
      "word": "diminish",
      "phonetic": "/dɪˈmɪn.ɪʃ/",
      "meaning": "减少；缩小",
      "example": "The noise gradually diminished as we moved away."
    },
    {
      "word": "evaluate",
      "phonetic": "/ɪˈvæl.ju.eɪt/",
      "meaning": "评估",
      "example": "We need to evaluate the effectiveness of the program."
    },
    {
      "word": "flourish",
      "phonetic": "/ˈflʌr.ɪʃ/",
      "meaning": "繁荣；茂盛",
      "example": "The business began to flourish after the new policy."
    },
    {
      "word": "hypothesis",
      "phonetic": "/haɪˈpɒθ.ə.sɪs/",
      "meaning": "假设",
      "example": "The scientist tested her hypothesis through experiments."
    },
    {
      "word": "implement",
      "phonetic": "/ˈɪm.plɪ.ment/",
      "meaning": "实施",
      "example": "The school will implement the new curriculum next year."
    },
    {
      "word": "legitimate",
      "phonetic": "/lɪˈdʒɪt.ɪ.mət/",
      "meaning": "合法的；正当的",
      "example": "That is a legitimate concern that we should address."
    },
    {
      "word": "predominant",
      "phonetic": "/prɪˈdɒm.ɪ.nənt/",
      "meaning": "主要的",
      "example": "English is the predominant language in international business."
    },
    {
      "word": "comprehend",
      "phonetic": "/ˌkɒm.prɪˈhend/",
      "meaning": "理解；领悟",
      "example": "It takes time to comprehend the full complexity of this issue."
    },
    {
      "word": "consequence",
      "phonetic": "/ˈkɒn.sɪ.kwəns/",
      "meaning": "后果；结果",
      "example": "Every action has a consequence that we must consider."
    },
    {
      "word": "contemporary",
      "phonetic": "/kənˈtem.pər.ər.i/",
      "meaning": "当代的；同时代的",
      "example": "Contemporary art often challenges traditional boundaries."
    },
    {
      "word": "controversy",
      "phonetic": "/ˈkɒn.trə.vɜː.si/",
      "meaning": "争议；争论",
      "example": "The new policy sparked considerable controversy among citizens."
    },
    {
      "word": "conventional",
      "phonetic": "/kənˈven.ʃən.əl/",
      "meaning": "传统的；常规的",
      "example": "She chose a conventional career path rather than pursuing her passion."
    },
    {
      "word": "coordinate",
      "phonetic": "/kəʊˈɔː.dɪ.neɪt/",
      "meaning": "协调；配合",
      "example": "We need to coordinate our efforts to complete the project on time."
    },
    {
      "word": "cultivate",
      "phonetic": "/ˈkʌl.tɪ.veɪt/",
      "meaning": "培养；耕作",
      "example": "Teachers cultivate critical thinking skills in their students."
    },
    {
      "word": "decade",
      "phonetic": "/ˈdek.eɪd/",
      "meaning": "十年",
      "example": "Technology has transformed dramatically over the past decade."
    },
    {
      "word": "decline",
      "phonetic": "/dɪˈklaɪn/",
      "meaning": "下降；拒绝",
      "example": "The company saw a sharp decline in profits last quarter."
    },
    {
      "word": "demonstrate",
      "phonetic": "/ˈdem.ən.streɪt/",
      "meaning": "证明；演示",
      "example": "The experiment demonstrates the effectiveness of this approach."
    },
    {
      "word": "derive",
      "phonetic": "/dɪˈraɪv/",
      "meaning": "获得；源于",
      "example": "Many English words derive from Latin and Greek origins."
    },
    {
      "word": "dilemma",
      "phonetic": "/dɪˈlem.ə/",
      "meaning": "困境；进退两难",
      "example": "She faced a dilemma between choosing career or family."
    },
    {
      "word": "diminish",
      "phonetic": "/dɪˈmɪn.ɪʃ/",
      "meaning": "减少；削弱",
      "example": "His influence began to diminish after the scandal."
    },
    {
      "word": "discipline",
      "phonetic": "/ˈdɪs.ə.plɪn/",
      "meaning": "纪律；学科",
      "example": "Self-discipline is essential for achieving long-term goals."
    },
    {
      "word": "distinguish",
      "phonetic": "/dɪˈstɪŋ.gwɪʃ/",
      "meaning": "区分；辨别",
      "example": "It is important to distinguish fact from opinion."
    },
    {
      "word": "diverse",
      "phonetic": "/daɪˈvɜːs/",
      "meaning": "多样的；不同的",
      "example": "Our team comprises people from diverse cultural backgrounds."
    },
    {
      "word": "dominate",
      "phonetic": "/ˈdɒm.ɪ.neɪt/",
      "meaning": "支配；统治",
      "example": "A few large companies dominate the global market."
    },
    {
      "word": "elaborate",
      "phonetic": "/ɪˈlæb.ər.ət/",
      "meaning": "详尽阐述；精心制作",
      "example": "Could you elaborate on your proposal for the new project?"
    },
    {
      "word": "embrace",
      "phonetic": "/ɪmˈbreɪs/",
      "meaning": "拥抱；接受",
      "example": "Companies must embrace digital transformation to stay competitive."
    },
    {
      "word": "emerge",
      "phonetic": "/ɪˈmɜːdʒ/",
      "meaning": "出现；浮现",
      "example": "New opportunities emerged from the economic crisis."
    },
    {
      "word": "emphasize",
      "phonetic": "/ˈem.fə.saɪz/",
      "meaning": "强调",
      "example": "The speaker emphasized the importance of education."
    },
    {
      "word": "enable",
      "phonetic": "/ɪˈneɪ.bəl/",
      "meaning": "使能够；使可行",
      "example": "This software enables users to work more efficiently."
    },
    {
      "word": "encounter",
      "phonetic": "/ɪnˈkaʊn.tər/",
      "meaning": "遭遇；遇到",
      "example": "You may encounter unexpected challenges along the way."
    },
    {
      "word": "enormous",
      "phonetic": "/ɪˈnɔː.məs/",
      "meaning": "巨大的；庞大的",
      "example": "The project required an enormous amount of resources."
    },
    {
      "word": "ensure",
      "phonetic": "/ɪnˈʃʊər/",
      "meaning": "确保；保证",
      "example": "Please ensure all documents are submitted before the deadline."
    },
    {
      "word": "enterprise",
      "phonetic": "/ˈen.tə.praɪz/",
      "meaning": "企业；事业",
      "example": "The small enterprise grew into a multinational corporation."
    },
    {
      "word": "evident",
      "phonetic": "/ˈev.ɪ.dənt/",
      "meaning": "明显的；清楚的",
      "example": "It became evident that the plan needed revision."
    },
    {
      "word": "evolve",
      "phonetic": "/ɪˈvɒlv/",
      "meaning": "进化；发展",
      "example": "Languages evolve over time to reflect social changes."
    },
    {
      "word": "exceed",
      "phonetic": "/ɪkˈsiːd/",
      "meaning": "超过；超越",
      "example": "Demand for the product exceeded all expectations."
    },
    {
      "word": "exclude",
      "phonetic": "/ɪkˈskluːd/",
      "meaning": "排除；不包括",
      "example": "The insurance policy excludes coverage for pre-existing conditions."
    },
    {
      "word": "execute",
      "phonetic": "/ˈek.sɪ.kjuːt/",
      "meaning": "执行；实施",
      "example": "The team executed the marketing campaign flawlessly."
    },
    {
      "word": "exhibit",
      "phonetic": "/ɪɡˈzɪb.ɪt/",
      "meaning": "展示；展览",
      "example": "The museum exhibits artifacts from ancient civilizations."
    },
    {
      "word": "expand",
      "phonetic": "/ɪkˈspænd/",
      "meaning": "扩大；扩展",
      "example": "The company plans to expand its operations into Asia."
    },
    {
      "word": "explicit",
      "phonetic": "/ɪkˈsplɪs.ɪt/",
      "meaning": "明确的；清楚的",
      "example": "Please provide explicit instructions for this task."
    },
    {
      "word": "expose",
      "phonetic": "/ɪkˈspəʊz/",
      "meaning": "暴露；揭露",
      "example": "The investigation exposed corruption in the organization."
    },
    {
      "word": "extend",
      "phonetic": "/ɪkˈstend/",
      "meaning": "延长；延伸",
      "example": "We decided to extend the deadline by one week."
    },
    {
      "word": "facilitate",
      "phonetic": "/fəˈsɪl.ɪ.teɪt/",
      "meaning": "促进；便利",
      "example": "Good communication facilitates effective teamwork."
    },
    {
      "word": "fatal",
      "phonetic": "/ˈfeɪ.təl/",
      "meaning": "致命的；灾难性的",
      "example": "A fatal error in the system caused a major outage."
    },
    {
      "word": "feasible",
      "phonetic": "/ˈfiː.zə.bəl/",
      "meaning": "可行的；可能的",
      "example": "Is it feasible to complete the project within three months?"
    },
    {
      "word": "fluctuate",
      "phonetic": "/ˈflʌk.tʃu.eɪt/",
      "meaning": "波动；起伏",
      "example": "Prices tend to fluctuate based on supply and demand."
    },
    {
      "word": "fundamental",
      "phonetic": "/ˌfʌn.dəˈmen.təl/",
      "meaning": "基本的；根本的",
      "example": "Trust is fundamental to any healthy relationship."
    },
    {
      "word": "generate",
      "phonetic": "/ˈdʒen.ə.reɪt/",
      "meaning": "产生；生成",
      "example": "The new strategy generated significant revenue growth."
    },
    {
      "word": "genuine",
      "phonetic": "/ˈdʒen.ju.ɪn/",
      "meaning": "真实的；真诚的",
      "example": "Her genuine concern for others earned her great respect."
    },
    {
      "word": "hesitate",
      "phonetic": "/ˈhez.ɪ.teɪt/",
      "meaning": "犹豫；迟疑",
      "example": "Don't hesitate to ask if you need help."
    },
    {
      "word": "highlight",
      "phonetic": "/ˈhaɪ.laɪt/",
      "meaning": "强调；突出",
      "example": "The report highlights several key areas for improvement."
    },
    {
      "word": "identical",
      "phonetic": "/aɪˈden.tɪ.kəl/",
      "meaning": "完全相同的",
      "example": "The twins are nearly identical in appearance."
    },
    {
      "word": "immense",
      "phonetic": "/ɪˈmens/",
      "meaning": "巨大的；无限的",
      "example": "The project required immense effort and dedication."
    },
    {
      "word": "imply",
      "phonetic": "/ɪmˈplaɪ/",
      "meaning": "暗示；意味着",
      "example": "His silence implied that he disagreed with the decision."
    },
    {
      "word": "impose",
      "phonetic": "/ɪmˈpəʊz/",
      "meaning": "强加；征收",
      "example": "The government imposed new regulations on the industry."
    },
    {
      "word": "incentive",
      "phonetic": "/ɪnˈsen.tɪv/",
      "meaning": "激励；动机",
      "example": "Financial incentives can boost employee productivity."
    },
    {
      "word": "incorporate",
      "phonetic": "/ɪnˈkɔː.pə.reɪt/",
      "meaning": "包含；合并",
      "example": "We should incorporate feedback into the final design."
    },
    {
      "word": "indicate",
      "phonetic": "/ˈɪn.dɪ.keɪt/",
      "meaning": "表明；指示",
      "example": "Research indicates that exercise improves mental health."
    },
    {
      "word": "inevitable",
      "phonetic": "/ɪnˈev.ɪ.tə.bəl/",
      "meaning": "不可避免的",
      "example": "Change is inevitable in today's fast-paced world."
    },
    {
      "word": "influence",
      "phonetic": "/ˈɪn.flu.əns/",
      "meaning": "影响；作用",
      "example": "Parents have a significant influence on their children's values."
    },
    {
      "word": "inherent",
      "phonetic": "/ɪnˈhɪər.ənt/",
      "meaning": "固有的；内在的",
      "example": "There are inherent risks involved in any investment."
    },
    {
      "word": "inspect",
      "phonetic": "/ɪnˈspekt/",
      "meaning": "检查；视察",
      "example": "Safety inspectors visit the factory regularly."
    },
    {
      "word": "inspire",
      "phonetic": "/ɪnˈspaɪər/",
      "meaning": "激励；启发",
      "example": "Her story inspired many young people to pursue their dreams."
    },
    {
      "word": "intact",
      "phonetic": "/ɪnˈtækt/",
      "meaning": "完整的；未受损的",
      "example": "The ancient artifact remained remarkably intact after centuries."
    },
    {
      "word": "integrate",
      "phonetic": "/ˈɪn.tɪɡ.reɪt/",
      "meaning": "整合；融合",
      "example": "We need to integrate the new system with existing infrastructure."
    },
    {
      "word": "intense",
      "phonetic": "/ɪnˈtens/",
      "meaning": "强烈的；紧张的",
      "example": "The competition was intense, but we persevered."
    },
    {
      "word": "interpret",
      "phonetic": "/ɪnˈtɜː.prɪt/",
      "meaning": "解释；诠释",
      "example": "Different cultures interpret gestures differently."
    },
    {
      "word": "intervene",
      "phonetic": "/ˌɪn.təˈviːn/",
      "meaning": "干预；介入",
      "example": "The mediator intervened to resolve the dispute."
    },
    {
      "word": "intimate",
      "phonetic": "/ˈɪn.tɪ.mət/",
      "meaning": "亲密的；私密的",
      "example": "They shared an intimate conversation about their future plans."
    },
    {
      "word": "investigate",
      "phonetic": "/ɪnˈves.tɪɡeɪt/",
      "meaning": "调查；研究",
      "example": "Authorities are investigating the cause of the accident."
    },
    {
      "word": "justify",
      "phonetic": "/ˈdʒʌs.tɪ.faɪ/",
      "meaning": "证明...正当",
      "example": "Can you justify such a significant expense?"
    },
    {
      "word": "launch",
      "phonetic": "/lɔːntʃ/",
      "meaning": "发起；推出",
      "example": "The company will launch its new product next month."
    },
    {
      "word": "maintain",
      "phonetic": "/meɪnˈteɪn/",
      "meaning": "维持；保养",
      "example": "Regular maintenance ensures equipment runs smoothly."
    },
    {
      "word": "manipulate",
      "phonetic": "/məˈnɪp.jʊ.leɪt/",
      "meaning": "操纵；操作",
      "example": "Skilled traders manipulate data to predict market trends."
    },
    {
      "word": "massive",
      "phonetic": "/ˈmæs.ɪv/",
      "meaning": "大量的；大规模的",
      "example": "A massive crowd gathered for the concert."
    },
    {
      "word": "negotiate",
      "phonetic": "/nɪˈɡəʊ.ʃi.eɪt/",
      "meaning": "谈判；协商",
      "example": "Both parties agreed to negotiate a fair settlement."
    },
    {
      "word": "neutral",
      "phonetic": "/ˈnjuː.trəl/",
      "meaning": "中立的；中性的",
      "example": "Switzerland maintained a neutral stance during the conflict."
    },
    {
      "word": "notable",
      "phonetic": "/ˈnəʊ.tə.bəl/",
      "meaning": "值得注意的；显著的",
      "example": "The scientist made notable contributions to quantum physics."
    },
    {
      "word": "objective",
      "phonetic": "/əbˈdʒek.tɪv/",
      "meaning": "目标；客观的",
      "example": "Our primary objective is to improve customer satisfaction."
    },
    {
      "word": "obsolete",
      "phonetic": "/ˈɒb.sə.liːt/",
      "meaning": "过时的；被淘汰的",
      "example": "Traditional maps have become obsolete with GPS technology."
    },
    {
      "word": "obtain",
      "phonetic": "/əbˈteɪn/",
      "meaning": "获得；得到",
      "example": "You need a permit to obtain access to the restricted area."
    },
    {
      "word": "obvious",
      "phonetic": "/ˈɒb.vi.əs/",
      "meaning": "明显的；显而易见的",
      "example": "It was obvious that he was hiding something important."
    },
    {
      "word": "oppose",
      "phonetic": "/əˈpəʊz/",
      "meaning": "反对；抵制",
      "example": "Many residents opposed the construction of the new highway."
    },
    {
      "word": "optimistic",
      "phonetic": "/ˌɒp.tɪˈmɪs.tɪk/",
      "meaning": "乐观的",
      "example": "Despite the challenges, she remained optimistic about the outcome."
    },
    {
      "word": "overcome",
      "phonetic": "/ˌəʊ.vəˈkʌm/",
      "meaning": "克服；战胜",
      "example": "With determination, you can overcome any obstacle."
    },
    {
      "word": "overlook",
      "phonetic": "/ˌəʊ.vəˈlʊk/",
      "meaning": "忽略；俯瞰",
      "example": "Don't overlook the small details when planning a project."
    },
    {
      "word": "participate",
      "phonetic": "/pɑːˈtɪs.ɪ.peɪt/",
      "meaning": "参与；参加",
      "example": "Students are encouraged to participate in extracurricular activities."
    },
    {
      "word": "perceive",
      "phonetic": "/pəˈsiːv/",
      "meaning": "感知；认为",
      "example": "People perceive the same situation differently based on experience."
    },
    {
      "word": "permanent",
      "phonetic": "/ˈpɜː.mə.nənt/",
      "meaning": "永久的；持久的",
      "example": "He was offered a permanent position after his internship."
    },
    {
      "word": "perspective",
      "phonetic": "/pəˈspek.tɪv/",
      "meaning": "视角；观点",
      "example": "Try to view the problem from a different perspective."
    },
    {
      "word": "phenomenon",
      "phonetic": "/fɪˈnɒm.ɪ.nən/",
      "meaning": "现象",
      "example": "Climate change is a global phenomenon affecting everyone."
    },
    {
      "word": "positive",
      "phonetic": "/ˈpɒz.ə.tɪv/",
      "meaning": "积极的；正面的",
      "example": "Maintaining a positive attitude helps overcome difficulties."
    },
    {
      "word": "potential",
      "phonetic": "/pəˈten.ʃəl/",
      "meaning": "潜在的；可能性",
      "example": "The region has enormous potential for renewable energy."
    },
    {
      "word": "precise",
      "phonetic": "/prɪˈsaɪs/",
      "meaning": "精确的；准确的",
      "example": "Scientists need precise measurements for valid conclusions."
    },
    {
      "word": "predict",
      "phonetic": "/prɪˈdɪkt/",
      "meaning": "预测；预报",
      "example": "Economists struggle to predict market movements accurately."
    },
    {
      "word": "preserve",
      "phonetic": "/prɪˈzɜːv/",
      "meaning": "保护；保存",
      "example": "Efforts to preserve endangered species are crucial."
    },
    {
      "word": "privilege",
      "phonetic": "/ˈprɪv.ɪ.lɪdʒ/",
      "meaning": "特权；荣幸",
      "example": "Education should be a right, not a privilege."
    },
    {
      "word": "proceed",
      "phonetic": "/prəˈsiːd/",
      "meaning": "继续；进行",
      "example": "Let us proceed to the next item on the agenda."
    },
    {
      "word": "profound",
      "phonetic": "/prəˈfaʊnd/",
      "meaning": "深刻的；意义深远的",
      "example": "The book had a profound impact on my thinking."
    },
    {
      "word": "prohibit",
      "phonetic": "/prəˈhɪb.ɪt/",
      "meaning": "禁止；阻止",
      "example": "Smoking is prohibited in all public buildings."
    },
    {
      "word": "promote",
      "phonetic": "/prəˈməʊt/",
      "meaning": "促进；提升",
      "example": "Regular exercise promotes overall health and well-being."
    },
    {
      "word": "proportion",
      "phonetic": "/prəˈpɔː.ʃən/",
      "meaning": "比例；部分",
      "example": "A large proportion of the budget goes to research."
    },
    {
      "word": "prospect",
      "phonetic": "/ˈprɒs.pekt/",
      "meaning": "前景；展望",
      "example": "The job offers excellent prospects for career advancement."
    },
    {
      "word": "pursue",
      "phonetic": "/pəˈsjuː/",
      "meaning": "追求；从事",
      "example": "She decided to pursue a degree in environmental science."
    },
    {
      "word": "radical",
      "phonetic": "/ˈræd.ɪ.kəl/",
      "meaning": "激进的；根本的",
      "example": "The company made radical changes to its business model."
    },
    {
      "word": "realistic",
      "phonetic": "/ˌriː.əˈlɪs.tɪk/",
      "meaning": "现实的；务实的",
      "example": "Set realistic goals that you can actually achieve."
    },
    {
      "word": "recommend",
      "phonetic": "/ˌrek.əˈmend/",
      "meaning": "推荐；建议",
      "example": "I highly recommend reading this book for deeper understanding."
    },
    {
      "word": "relevant",
      "phonetic": "/ˈrel.ə.vənt/",
      "meaning": "相关的；切题的",
      "example": "Only include information relevant to the topic at hand."
    },
    {
      "word": "reluctant",
      "phonetic": "/rɪˈlʌk.tənt/",
      "meaning": "不情愿的；勉强的",
      "example": "He was reluctant to share his personal experiences."
    },
    {
      "word": "remarkable",
      "phonetic": "/rɪˈmɑː.kə.bəl/",
      "meaning": "非凡的；显著的",
      "example": "She showed remarkable courage during the crisis."
    },
    {
      "word": "remedy",
      "phonetic": "/ˈrem.ə.di/",
      "meaning": "补救；治疗",
      "example": "The government proposed a remedy for the housing shortage."
    },
    {
      "word": "resemble",
      "phonetic": "/rɪˈzem.bəl/",
      "meaning": "像；类似",
      "example": "The twins resemble each other so much that people confuse them."
    },
    {
      "word": "resolve",
      "phonetic": "/rɪˈzɒlv/",
      "meaning": "解决；下定决心",
      "example": "We must resolve this issue before moving forward."
    },
    {
      "word": "restore",
      "phonetic": "/rɪˈstɔːr/",
      "meaning": "恢复；修复",
      "example": "Efforts to restore the historic building took five years."
    },
    {
      "word": "retain",
      "phonetic": "/rɪˈteɪn/",
      "meaning": "保留；保持",
      "example": "The company aims to retain its best employees."
    },
    {
      "word": "reveal",
      "phonetic": "/rɪˈviːl/",
      "meaning": "揭示；透露",
      "example": "The investigation revealed shocking truths about the scandal."
    },
    {
      "word": "revolution",
      "phonetic": "/ˌrev.əˈluː.ʃən/",
      "meaning": "革命；变革",
      "example": "The internet revolutionized how we communicate globally."
    },
    {
      "word": "sacrifice",
      "phonetic": "/ˈsæk.rɪ.faɪs/",
      "meaning": "牺牲；奉献",
      "example": "Parents often sacrifice their own comfort for their children."
    },
    {
      "word": "significant",
      "phonetic": "/sɪɡˈnɪf.ɪ.kənt/",
      "meaning": "重要的；显著的",
      "example": "There has been a significant improvement in air quality."
    },
    {
      "word": "sophisticated",
      "phonetic": "/səˈfɪs.tɪ.keɪ.tɪd/",
      "meaning": "复杂的；精密的",
      "example": "Modern smartphones use sophisticated AI algorithms."
    },
    {
      "word": "speculate",
      "phonetic": "/ˈspek.jʊ.leɪt/",
      "meaning": "推测；投机",
      "example": "Experts speculate about the future of artificial intelligence."
    },
    {
      "word": "stable",
      "phonetic": "/ˈsteɪ.bəl/",
      "meaning": "稳定的；牢固的",
      "example": "A stable economy attracts foreign investors."
    },
    {
      "word": "stimulate",
      "phonetic": "/ˈstɪm.jʊ.leɪt/",
      "meaning": "刺激；促进",
      "example": "Lower interest rates stimulate consumer spending."
    },
    {
      "word": "strategy",
      "phonetic": "/ˈstræt.ə.dʒi/",
      "meaning": "战略；策略",
      "example": "Developing a clear strategy is key to business success."
    },
    {
      "word": "substantial",
      "phonetic": "/səbˈstæn.ʃəl/",
      "meaning": "大量的；实质的",
      "example": "The project requires substantial investment upfront."
    },
    {
      "word": "sufficient",
      "phonetic": "/səˈfɪʃ.ənt/",
      "meaning": "充足的；足够的",
      "example": "Do you have sufficient evidence to support your claim?"
    },
    {
      "word": "summarize",
      "phonetic": "/ˈsʌm.ə.raɪz/",
      "meaning": "总结；概括",
      "example": "Can you summarize the main points of the article?"
    },
    {
      "word": "superior",
      "phonetic": "/suːˈpɪər.i.ər/",
      "meaning": "优越的；上级的",
      "example": "This product is superior to its competitors in quality."
    },
    {
      "word": "supplement",
      "phonetic": "/ˈsʌp.lɪ.mənt/",
      "meaning": "补充；增补",
      "example": "Vitamin supplements can support a balanced diet."
    },
    {
      "word": "sustain",
      "phonetic": "/səˈsteɪn/",
      "meaning": "维持；支撑",
      "example": "Small businesses struggle to sustain themselves during recessions."
    },
    {
      "word": "tackle",
      "phonetic": "/ˈtæk.əl/",
      "meaning": "处理；解决",
      "example": "We need to tackle the root causes of poverty."
    },
    {
      "word": "tendency",
      "phonetic": "/ˈten.dən.si/",
      "meaning": "趋势；倾向",
      "example": "There is a tendency for people to resist change."
    },
    {
      "word": "terminate",
      "phonetic": "/ˈtɜː.mɪ.neɪt/",
      "meaning": "终止；结束",
      "example": "The contract was terminated due to breach of agreement."
    },
    {
      "word": "theme",
      "phonetic": "/θiːm/",
      "meaning": "主题；主旨",
      "example": "The central theme of the novel is redemption and forgiveness."
    },
    {
      "word": "threaten",
      "phonetic": "/ˈθret.ən/",
      "meaning": "威胁；恐吓",
      "example": "Rising sea levels threaten coastal communities worldwide."
    },
    {
      "word": "tolerate",
      "phonetic": "/ˈtɒl.ə.reɪt/",
      "meaning": "容忍；忍受",
      "example": "We cannot tolerate discrimination in any form."
    },
    {
      "word": "transform",
      "phonetic": "/trænsˈfɔːm/",
      "meaning": "改变；转变",
      "example": "Technology has transformed how we live and work."
    },
    {
      "word": "tremendous",
      "phonetic": "/trɪˈmen.dəs/",
      "meaning": "巨大的；极好的",
      "example": "The team made tremendous progress over the past year."
    },
    {
      "word": "ultimate",
      "phonetic": "/ˈʌl.tɪ.mət/",
      "meaning": "最终的；根本的",
      "example": "Our ultimate goal is to create a sustainable future."
    },
    {
      "word": "undergo",
      "phonetic": "/ˌʌn.dəˈɡəʊ/",
      "meaning": "经历；经受",
      "example": "The city underwent major reconstruction after the earthquake."
    },
    {
      "word": "unanimous",
      "phonetic": "/juːˈæn.ɪ.məs/",
      "meaning": "一致同意的",
      "example": "The jury reached a unanimous verdict after deliberation."
    },
    {
      "word": "unique",
      "phonetic": "/juːˈniːk/",
      "meaning": "独特的；独一无二的",
      "example": "Each person has a unique perspective to contribute."
    },
    {
      "word": "utilize",
      "phonetic": "/ˈjuː.tɪ.laɪz/",
      "meaning": "利用；使用",
      "example": "We should utilize renewable energy sources whenever possible."
    },
    {
      "word": "valid",
      "phonetic": "/ˈvæl.ɪd/",
      "meaning": "有效的；合理的",
      "example": "Your ticket is valid for one year from the date of purchase."
    },
    {
      "word": "versatile",
      "phonetic": "/ˈvɜː.sə.taɪl/",
      "meaning": "多才多艺的；多功能的",
      "example": "She is a versatile actress who excels in various genres."
    },
    {
      "word": "vigorous",
      "phonetic": "/ˈvɪɡ.ər.əs/",
      "meaning": "有力的；精力充沛的",
      "example": "Regular vigorous exercise strengthens the heart and lungs."
    },
    {
      "word": "violate",
      "phonetic": "/ˈvaɪ.ə.leɪt/",
      "meaning": "违反；侵犯",
      "example": "Any attempt to violate the terms will result in penalties."
    },
    {
      "word": "voluntary",
      "phonetic": "/ˈvɒl.ən.tri/",
      "meaning": "自愿的；义务的",
      "example": "Voluntary work provides valuable experience for students."
    },
    {
      "word": "welfare",
      "phonetic": "/ˈwel.feər/",
      "meaning": "福利；幸福",
      "example": "The government introduced policies to improve public welfare."
    },
    {
      "word": "widespread",
      "phonetic": "/ˈwaɪd.spred/",
      "meaning": "广泛的；普遍的",
      "example": "There is widespread support for environmental protection."
    },
    {
      "word": "witness",
      "phonetic": "/ˈwɪt.nəs/",
      "meaning": "目击；见证",
      "example": "History witnessed many remarkable achievements in science."
    }
  ],
  "advanced": [
    {
      "word": "ubiquitous",
      "phonetic": "/juːˈbɪk.wɪ.təs/",
      "meaning": "无处不在的",
      "example": "Smartphones have become ubiquitous in modern society."
    },
    {
      "word": "ephemeral",
      "phonetic": "/ɪˈfem.ər.əl/",
      "meaning": "短暂的",
      "example": "Fame in the digital age can be remarkably ephemeral."
    },
    {
      "word": "pragmatic",
      "phonetic": "/præɡˈmæt.ɪk/",
      "meaning": "务实的",
      "example": "We need a pragmatic approach to solving this problem."
    },
    {
      "word": "eloquent",
      "phonetic": "/ˈel.ə.kwənt/",
      "meaning": "雄辩的",
      "example": "She gave an eloquent speech that moved the audience."
    },
    {
      "word": "ambiguous",
      "phonetic": "/æmˈbɪɡ.ju.əs/",
      "meaning": "模棱两可的",
      "example": "The contract language was deliberately ambiguous."
    },
    {
      "word": "meticulous",
      "phonetic": "/məˈtɪk.jə.ləs/",
      "meaning": "一丝不苟的",
      "example": "He is meticulous in his attention to detail."
    },
    {
      "word": "conundrum",
      "phonetic": "/kəˈnʌn.drəm/",
      "meaning": "难题；困境",
      "example": "The team faced a conundrum that seemed impossible to resolve."
    },
    {
      "word": "juxtapose",
      "phonetic": "/ˌdʒʌk.stəˈpəʊz/",
      "meaning": "并列；对比",
      "example": "The artist juxtaposed light and dark to create contrast."
    },
    {
      "word": "mitigate",
      "phonetic": "/ˈmɪt.ɪ.ɡeɪt/",
      "meaning": "减轻；缓解",
      "example": "Steps must be taken to mitigate the impact of climate change."
    },
    {
      "word": "scrutinize",
      "phonetic": "/ˈskruː.tɪ.naɪz/",
      "meaning": "仔细审查",
      "example": "The committee will scrutinize every detail of the proposal."
    },
    {
      "word": "superfluous",
      "phonetic": "/suːˈpɜː.flu.əs/",
      "meaning": "多余的",
      "example": "Remove any superfluous words from your essay."
    },
    {
      "word": "proliferate",
      "phonetic": "/prəˈlɪf.ər.eɪt/",
      "meaning": "激增；扩散",
      "example": "Social media platforms have proliferated in recent years."
    },
    {
      "word": "dilemma",
      "phonetic": "/dɪˈlem.ə/",
      "meaning": "困境",
      "example": "She faced a moral dilemma that troubled her greatly."
    },
    {
      "word": "aesthetic",
      "phonetic": "/iːsˈθet.ɪk/",
      "meaning": "美学的",
      "example": "The building has both aesthetic and functional value."
    },
    {
      "word": "benevolent",
      "phonetic": "/bəˈnev.əl.ənt/",
      "meaning": "仁慈的",
      "example": "The benevolent donor gave millions to charity."
    },
    {
      "word": "capricious",
      "phonetic": "/kəˈprɪʃ.əs/",
      "meaning": "善变的",
      "example": "The weather in spring can be quite capricious."
    },
    {
      "word": "deleterious",
      "phonetic": "/ˌdel.ɪˈtɪə.ri.əs/",
      "meaning": "有害的",
      "example": "Smoking has deleterious effects on health."
    },
    {
      "word": "exacerbate",
      "phonetic": "/ɪɡˈzæs.ə.beɪt/",
      "meaning": "恶化；加剧",
      "example": "The drought was exacerbated by the lack of rainfall."
    },
    {
      "word": "fastidious",
      "phonetic": "/fæˈstɪd.i.əs/",
      "meaning": "挑剔的",
      "example": "She is fastidious about the cleanliness of her home."
    },
    {
      "word": "gregarious",
      "phonetic": "/ɡrɪˈɡeə.ri.əs/",
      "meaning": "爱社交的",
      "example": "He is a gregarious person who loves parties."
    },
    {
      "word": "hegemony",
      "phonetic": "/hɪˈdʒem.ə.ni/",
      "meaning": "霸权",
      "example": "The country sought to establish hegemony over the region."
    },
    {
      "word": "idiosyncratic",
      "phonetic": "/ˌɪd.i.əˌsɪŋˈkræt.ɪk/",
      "meaning": "独特的",
      "example": "Her idiosyncratic style is instantly recognizable."
    },
    {
      "word": "labyrinth",
      "phonetic": "/ˈlæb.ə.rɪnθ/",
      "meaning": "迷宫",
      "example": "The old city is a labyrinth of narrow streets."
    },
    {
      "word": "magnanimous",
      "phonetic": "/mæɡˈnæn.ɪ.məs/",
      "meaning": "宽宏大量的",
      "example": "She was magnanimous in victory, praising her opponent."
    },
    {
      "word": "nefarious",
      "phonetic": "/nɪˈfeə.ri.əs/",
      "meaning": "邪恶的",
      "example": "The villain had a nefarious plan to take over the city."
    },
    {
      "word": "ostentatious",
      "phonetic": "/ˌɒs.tenˈteɪ.ʃəs/",
      "meaning": "炫耀的",
      "example": "His ostentatious display of wealth annoyed many people."
    },
    {
      "word": "pernicious",
      "phonetic": "/pəˈnɪʃ.əs/",
      "meaning": "有害的；恶性的",
      "example": "The pernicious effects of corruption are far-reaching."
    },
    {
      "word": "quintessential",
      "phonetic": "/ˌkwɪn.tɪˈsen.ʃəl/",
      "meaning": "典型的",
      "example": "She is the quintessential example of a good leader."
    },
    {
      "word": "recalcitrant",
      "phonetic": "/rɪˈkæl.sɪ.trənt/",
      "meaning": "顽抗的",
      "example": "The recalcitrant student refused to follow the rules."
    },
    {
      "word": "sycophant",
      "phonetic": "/ˈsɪk.ə.fænt/",
      "meaning": "谄媚者",
      "example": "The king was surrounded by sycophants."
    },
    {
      "word": "tenacious",
      "phonetic": "/təˈneɪ.ʃəs/",
      "meaning": "顽强的",
      "example": "She was tenacious in her pursuit of justice."
    },
    {
      "word": "unprecedented",
      "phonetic": "/ʌnˈpres.ɪ.den.tɪd/",
      "meaning": "史无前例的",
      "example": "The pandemic caused unprecedented disruption worldwide."
    },
    {
      "word": "vicissitude",
      "phonetic": "/vɪˈsɪs.ɪ.tjuːd/",
      "meaning": "变迁；兴衰",
      "example": "She endured the vicissitudes of life with great courage."
    },
    {
      "word": "whimsical",
      "phonetic": "/ˈwɪm.zɪ.kəl/",
      "meaning": "异想天开的",
      "example": "The garden had a whimsical design full of surprises."
    },
    {
      "word": "zealous",
      "phonetic": "/ˈzel.əs/",
      "meaning": "热情的",
      "example": "He is a zealous advocate for environmental protection."
    },
    {
      "word": "acquiesce",
      "phonetic": "/ˌæk.wiˈes/",
      "meaning": "默许",
      "example": "She reluctantly acquiesced to their demands."
    },
    {
      "word": "belligerent",
      "phonetic": "/bəˈlɪdʒ.ər.ənt/",
      "meaning": "好战的",
      "example": "His belligerent attitude made negotiations difficult."
    },
    {
      "word": "clandestine",
      "phonetic": "/klænˈdes.tɪn/",
      "meaning": "秘密的",
      "example": "They held clandestine meetings to plan the operation."
    },
    {
      "word": "didactic",
      "phonetic": "/daɪˈdæk.tɪk/",
      "meaning": "说教的",
      "example": "The novel has a didactic tone that teaches moral lessons."
    },
    {
      "word": "equanimity",
      "phonetic": "/ˌek.wəˈnɪm.ɪ.ti/",
      "meaning": "镇定",
      "example": "She handled the crisis with remarkable equanimity."
    },
    {
      "word": "fortuitous",
      "phonetic": "/fɔːˈtjuː.ɪ.təs/",
      "meaning": "偶然的；幸运的",
      "example": "It was a fortuitous meeting that changed her career."
    },
    {
      "word": "hubris",
      "phonetic": "/ˈhjuː.brɪs/",
      "meaning": "傲慢",
      "example": "His hubris led to his eventual downfall."
    },
    {
      "word": "impeccable",
      "phonetic": "/ɪmˈpek.ə.bəl/",
      "meaning": "无可挑剔的",
      "example": "Her English grammar is absolutely impeccable."
    },
    {
      "word": "jeopardize",
      "phonetic": "/ˈdʒep.ə.daɪz/",
      "meaning": "危及",
      "example": "Reckless spending could jeopardize the company's future."
    },
    {
      "word": "lucid",
      "phonetic": "/ˈluː.sɪd/",
      "meaning": "清晰的",
      "example": "She gave a lucid explanation of the complex theory."
    },
    {
      "word": "mundane",
      "phonetic": "/mʌnˈdeɪn/",
      "meaning": "平凡的",
      "example": "He wanted to escape the mundane routine of daily life."
    },
    {
      "word": "nonchalant",
      "phonetic": "/ˈnɒn.ʃə.lənt/",
      "meaning": "漫不经心的",
      "example": "He gave a nonchalant shrug as if he did not care."
    },
    {
      "word": "obsequious",
      "phonetic": "/əbˈsiː.kwi.əs/",
      "meaning": "谄媚的",
      "example": "The obsequious waiter hovered around our table all evening."
    },
    {
      "word": "paradigm",
      "phonetic": "/ˈpær.ə.daɪm/",
      "meaning": "范式",
      "example": "The discovery created a paradigm shift in scientific thinking."
    },
    {
      "word": "aberration",
      "phonetic": "/ˌæb.əˈreɪ.ʃən/",
      "meaning": "偏差，异常",
      "example": "The heat wave was an aberration from the usual cool weather."
    },
    {
      "word": "abstain",
      "phonetic": "/əbˈsteɪn/",
      "meaning": "弃权，戒除",
      "example": "He decided to abstain from voting on the controversial issue."
    },
    {
      "word": "acquiesce",
      "phonetic": "/ˌæk.wiˈes/",
      "meaning": "默许，勉强同意",
      "example": "She acquiesced to her parents' demands despite her reservations."
    },
    {
      "word": "admonish",
      "phonetic": "/ədˈmɒn.ɪʃ/",
      "meaning": "告诫，警告",
      "example": "The teacher admonished the students for talking during the exam."
    },
    {
      "word": "aesthetic",
      "phonetic": "/iːsˈθet.ɪk/",
      "meaning": "美学的",
      "example": "The building's aesthetic appeal made it a city landmark."
    },
    {
      "word": "amalgamate",
      "phonetic": "/əˈmæl.ɡə.meɪt/",
      "meaning": "合并，混合",
      "example": "The two companies amalgamated to form a larger corporation."
    },
    {
      "word": "ambivalent",
      "phonetic": "/æmˈbɪv.əl.ənt/",
      "meaning": "矛盾的，犹豫不决的",
      "example": "She felt ambivalent about accepting the job offer abroad."
    },
    {
      "word": "ameliorate",
      "phonetic": "/əˈmiːl.jə.reɪt/",
      "meaning": "改善，改良",
      "example": "New policies were introduced to ameliorate living conditions in slums."
    },
    {
      "word": "anachronism",
      "phonetic": "/əˈnæk.rə.nɪz.əm/",
      "meaning": "时代错误，过时事物",
      "example": "Using a typewriter in the digital age is considered an anachronism."
    },
    {
      "word": "anomaly",
      "phonetic": "/əˈnɒm.ə.li/",
      "meaning": "异常现象",
      "example": "The scientist discovered an anomaly in the data that required further investigation."
    },
    {
      "word": "antagonistic",
      "phonetic": "/ænˌtæɡ.əˈnɪs.tɪk/",
      "meaning": "敌对的，对抗性的",
      "example": "The antagonistic relationship between the two nations led to prolonged conflict."
    },
    {
      "word": "antithesis",
      "phonetic": "/ænˈtɪθ.ə.sɪs/",
      "meaning": "对立面，正相反",
      "example": "Love is the antithesis of hatred; they cannot coexist peacefully."
    },
    {
      "word": "apathy",
      "phonetic": "/ˈæp.ə.θi/",
      "meaning": "冷漠，无动于衷",
      "example": "Voter apathy was cited as a major reason for low turnout in the election."
    },
    {
      "word": "appease",
      "phonetic": "/əˈpiːz/",
      "meaning": "安抚，平息",
      "example": "The government tried to appease protesters by promising reforms."
    },
    {
      "word": "arcane",
      "phonetic": "/ɑːˈkeɪn/",
      "meaning": "晦涩难懂的，神秘的",
      "example": "The arcane rituals of the ancient society remained a mystery to outsiders."
    },
    {
      "word": "ascetic",
      "phonetic": "/əˈset.ɪk/",
      "meaning": "苦行的，禁欲的",
      "example": "The monk lived an ascetic life, renouncing all material possessions."
    },
    {
      "word": "assuage",
      "phonetic": "/əˈsweɪdʒ/",
      "meaning": "缓和，减轻",
      "example": "Nothing could assuage his grief after losing his beloved pet."
    },
    {
      "word": "audacious",
      "phonetic": "/ɔːˈdeɪ.ʃəs/",
      "meaning": "大胆的，鲁莽的",
      "example": "Her audacious plan to climb Everest without oxygen shocked everyone."
    },
    {
      "word": "avarice",
      "phonetic": "/ˈæv.ər.ɪs/",
      "meaning": "贪婪",
      "example": "The king's avarice led him to tax his subjects into poverty."
    },
    {
      "word": "beneficent",
      "phonetic": "/bɪˈnef.ɪ.sənt/",
      "meaning": "仁慈的，慈善的",
      "example": "The beneficent donor funded scholarships for underprivileged students."
    },
    {
      "word": "bureaucratic",
      "phonetic": "/ˌbjʊə.rəˈkræt.ɪk/",
      "meaning": "官僚的，繁文缛节的",
      "example": "The bureaucratic process delayed the approval of the project by months."
    },
    {
      "word": "cacophony",
      "phonetic": "/kəˈkɒf.ə.ni/",
      "meaning": "刺耳的声音，嘈杂",
      "example": "The cacophony of car horns and shouting filled the busy intersection."
    },
    {
      "word": "capricious",
      "phonetic": "/kəˈprɪ.ʃəs/",
      "meaning": "反复无常的，任性的",
      "example": "The capricious weather changed from sunshine to rain within minutes."
    },
    {
      "word": "catalyst",
      "phonetic": "/ˈkæt.ə.lɪst/",
      "meaning": "催化剂，促进因素",
      "example": "The invention of the internet served as a catalyst for global communication."
    },
    {
      "word": "chicanery",
      "phonetic": "/ʃɪˈkeɪ.nər.i/",
      "meaning": "欺骗手段，诡计",
      "example": "The politician's chicanery was exposed by investigative journalists."
    },
    {
      "word": "circumscribe",
      "phonetic": "/ˈsɜː.kəm.skraɪb/",
      "meaning": "限制，约束",
      "example": "The new regulations circumscribe the powers of the executive branch."
    },
    {
      "word": "circumvent",
      "phonetic": "/ˌsɜː.kəmˈvent/",
      "meaning": "规避，绕过",
      "example": "Companies often try to circumvent tax laws through offshore accounts."
    },
    {
      "word": "clandestine",
      "phonetic": "/klænˈdes.tɪn/",
      "meaning": "秘密的，暗中进行的",
      "example": "The clandestine meeting between the two leaders was never officially confirmed."
    },
    {
      "word": "cogent",
      "phonetic": "/ˈkəʊ.dʒənt/",
      "meaning": "令人信服的，有说服力的",
      "example": "She presented a cogent argument that convinced the entire committee."
    },
    {
      "word": "commensurate",
      "phonetic": "/kəˈmen.ʃər.ət/",
      "meaning": "相称的，相当的",
      "example": "His salary is commensurate with his experience and qualifications."
    },
    {
      "word": "complacent",
      "phonetic": "/kəmˈpleɪ.sənt/",
      "meaning": "自满的，得意的",
      "example": "The team became complacent after their early success and lost focus."
    },
    {
      "word": "conglomerate",
      "phonetic": "/kənˈɡlɒm.ər.ət/",
      "meaning": "企业集团，聚合物",
      "example": "The media conglomerate owns newspapers, TV stations, and streaming platforms."
    },
    {
      "word": "conundrum",
      "phonetic": "/kəˈnʌn.drəm/",
      "meaning": "难题，谜语",
      "example": "The detective faced a conundrum: all suspects had solid alibis."
    },
    {
      "word": "convergent",
      "phonetic": "/kənˈvɜː.dʒənt/",
      "meaning": "收敛的，趋同的",
      "example": "The convergent evolution of wings in bats and birds is a fascinating phenomenon."
    },
    {
      "word": "copious",
      "phonetic": "/ˈkəʊ.pi.əs/",
      "meaning": "丰富的，大量的",
      "example": "She took copious notes during the lecture to ensure she understood everything."
    },
    {
      "word": "corporeal",
      "phonetic": "/kɔːˈpɔː.ri.əl/",
      "meaning": "肉体的，实体的",
      "example": "The philosopher argued that the soul exists independently of any corporeal form."
    },
    {
      "word": "credulous",
      "phonetic": "/ˈkredjʊ.ləs/",
      "meaning": "轻信的，易受骗的",
      "example": "Credulous investors lost millions to the elaborate Ponzi scheme."
    },
    {
      "word": "culpable",
      "phonetic": "/ˈkʌlp.ə.bəl/",
      "meaning": "应受谴责的，有过失的",
      "example": "The company was found culpable for the environmental damage it caused."
    },
    {
      "word": "cursory",
      "phonetic": "/ˈkɜː.sər.i/",
      "meaning": "粗略的，草率的",
      "example": "He gave the document only a cursory glance before signing it."
    },
    {
      "word": "decadence",
      "phonetic": "/ˈdek.ə.dəns/",
      "meaning": "颓废，堕落",
      "example": "The novel portrays the decadence of the aristocracy before the revolution."
    },
    {
      "word": "deleterious",
      "phonetic": "/ˌdel.ɪˈtɪə.ri.əs/",
      "meaning": "有害的，有毒的",
      "example": "The deleterious effects of smoking on health are well documented."
    },
    {
      "word": "demagogue",
      "phonetic": "/ˈdem.ə.ɡɒɡ/",
      "meaning": "煽动民众的政客",
      "example": "The demagogue used fear and prejudice to rally support for his cause."
    },
    {
      "word": "diatribe",
      "phonetic": "/ˈdaɪ.ə.traɪb/",
      "meaning": "谩骂，抨击",
      "example": "The columnist launched a diatribe against the government's new policy."
    },
    {
      "word": "dichotomy",
      "phenetic": "/daɪˈkɒt.ə.mi/",
      "meaning": "二分法，对立",
      "example": "There is a false dichotomy between science and religion; they can coexist."
    },
    {
      "word": "didactic",
      "phonetic": "/daɪˈdæk.tɪk/",
      "meaning": "说教的，教导的",
      "example": "His didactic tone made the lecture feel more like a sermon than education."
    },
    {
      "word": "diffident",
      "phonetic": "/ˈdɪf.ɪ.dənt/",
      "meaning": "缺乏自信的，羞怯的",
      "example": "Her diffident manner hid a brilliant and creative mind."
    },
    {
      "word": "dilatory",
      "phonetic": "/ˈdɪl.ə.tər.i/",
      "meaning": "拖延的，慢吞吞的",
      "example": "The dilatory response from authorities frustrated the affected residents."
    },
    {
      "word": "disparate",
      "phonetic": "/ˈdɪs.pər.ət/",
      "meaning": "截然不同的，无法比较的",
      "example": "The study compared disparate cultures to find universal human behaviors."
    },
    {
      "word": "dissonance",
      "phonetic": "/ˈdɪs.ən.əns/",
      "meaning": "不一致，不和谐",
      "example": "Cognitive dissonance occurs when beliefs contradict actions or observations."
    },
    {
      "word": "dogmatic",
      "phonetic": "/dɒɡˈmæt.ɪk/",
      "meaning": "教条的，武断的",
      "example": "His dogmatic approach left no room for alternative viewpoints."
    },
    {
      "word": "ebullient",
      "phonetic": "/ɪˈbʊl.i.ənt/",
      "meaning": "热情洋溢的，沸腾的",
      "example": "Her ebullient personality made her popular among colleagues and friends alike."
    },
    {
      "word": "eclectic",
      "phonetic": "/ɪˈklek.tɪk/",
      "meaning": "折中的，兼收并蓄的",
      "example": "His eclectic taste in music ranges from classical to electronic."
    },
    {
      "word": "efficacious",
      "phonetic": "/ˌef.ɪˈkeɪ.ʃəs/",
      "meaning": "有效的，灵验的",
      "example": "The new vaccine proved highly efficacious in clinical trials."
    },
    {
      "word": "egalitarian",
      "phonetic": "/ɪˌɡæl.ɪˈteə.ri.ən/",
      "meaning": "平等主义的",
      "example": "The egalitarian principles of the movement inspired people worldwide."
    },
    {
      "word": "embellish",
      "phonetic": "/ɪmˈbel.ɪʃ/",
      "meaning": "装饰，润色，夸大",
      "example": "He tended to embellish his stories, making them more dramatic than reality."
    },
    {
      "word": "endemic",
      "phonetic": "/enˈdem.ɪk/",
      "meaning": "地方性的，流行的",
      "example": "Malaria remains endemic in many tropical regions despite eradication efforts."
    },
    {
      "word": "enervate",
      "phonetic": "/ˈen.ə.veɪt/",
      "meaning": "使衰弱，使无力",
      "example": "The intense heat enervated the workers, reducing their productivity significantly."
    },
    {
      "word": "engender",
      "phonetic": "/ɪnˈdʒen.dər/",
      "meaning": "产生，引起",
      "example": "The new policy engendered widespread debate across the political spectrum."
    },
    {
      "word": "ephemeral",
      "phonetic": "/ɪˈfem.ər.əl/",
      "meaning": "短暂的，朝生暮死的",
      "example": "Fashion trends are ephemeral; what is popular today may be forgotten tomorrow."
    },
    {
      "word": "equanimity",
      "phonetic": "/ˌek.wəˈnɪm.ə.ti/",
      "meaning": "平静，镇定",
      "example": "She faced the crisis with remarkable equanimity, remaining calm throughout."
    },
    {
      "word": "equivocate",
      "phonetic": "/ɪˈkwɪv.ə.keɪt/",
      "meaning": "含糊其辞，支吾其词",
      "example": "When asked about his involvement, he equivocated rather than giving a direct answer."
    },
    {
      "word": "erudite",
      "phonetic": "/ˈer.u.daɪt/",
      "meaning": "博学的，有学问的",
      "example": "The erudite professor captivated students with his vast knowledge of history."
    },
    {
      "word": "esoteric",
      "phonetic": "/ˌes.əˈter.ɪk/",
      "meaning": "深奥难懂的，秘传的",
      "example": "The esoteric symbols in the painting can only be understood by initiates."
    },
    {
      "word": "eulogy",
      "phonetic": "/ˈjuː.lə.dʒi/",
      "meaning": "悼词，颂词",
      "example": "She delivered a moving eulogy that celebrated her grandmother's extraordinary life."
    },
    {
      "word": "exacerbate",
      "phonetic": "/ɪɡˈzæs.ə.beɪt/",
      "meaning": "加剧，恶化",
      "example": "The drought was exacerbated by unusually high temperatures throughout summer."
    },
    {
      "word": "exculpate",
      "phonetic": "/ˈeks.kʌl.peɪt/",
      "meaning": "开脱，证明无罪",
      "example": "New evidence emerged that would exculpate the defendant of all charges."
    },
    {
      "word": "exigency",
      "phonetic": "/ɪkˈzɪdʒ.ən.si/",
      "meaning": "紧急情况，迫切需要",
      "example": "In times of exigency, normal procedures must sometimes be bypassed."
    },
    {
      "word": "extrapolate",
      "phonetic": "/ɪkˈtræp.ə.leɪt/",
      "meaning": "推断，外推",
      "example": "Scientists extrapolate future climate trends based on current data patterns."
    },
    {
      "word": "facetious",
      "phonetic": "/fəˈsiː.ʃəs/",
      "meaning": "滑稽的，爱开玩笑的",
      "example": "His facetious remark lightened the mood during the tense negotiation."
    },
    {
      "word": "fallacious",
      "phonetic": "/fəˈleɪ.ʃəs/",
      "meaning": "谬误的，骗人的",
      "example": "The argument was fallacious because it relied on a false premise."
    },
    {
      "word": "fastidious",
      "phonetic": "/fæˈstɪd.i.əs/",
      "meaning": "挑剔的，一丝不苟的",
      "example": "She is fastidious about grammar and corrects even minor errors in writing."
    },
    {
      "word": "foment",
      "phonetic": "/fəʊˈment/",
      "meaning": "煽动，激起",
      "example": "The radical group sought to foment unrest among the discontented population."
    },
    {
      "word": "fortuitous",
      "phonetic": "/fɔːˈtjuː.ɪ.təs/",
      "meaning": "偶然的，幸运的",
      "example": "Their fortuitous meeting at the airport led to a lifelong partnership."
    },
    {
      "word": "germane",
      "phonetic": "/dʒɜːˈmeɪn/",
      "meaning": "密切相关的，恰当的",
      "example": "Please keep your comments germane to the topic at hand."
    },
    {
      "word": "gregarious",
      "phonetic": "/ɡrɪˈɡeə.ri.əs/",
      "meaning": "爱社交的，群居的",
      "example": "His gregarious nature made him the life of every party he attended."
    },
    {
      "word": "hegemony",
      "phonetic": "/hɪˈdʒem.ə.ni/",
      "meaning": "霸权，领导权",
      "example": "The nation's economic hegemony allowed it to influence global trade policies."
    },
    {
      "word": "hyperbole",
      "phonetic": "/haɪˈpɜː.bə.li/",
      "meaning": "夸张法",
      "example": "Saying 'I've told you a million times' is an example of hyperbole."
    },
    {
      "word": "iconoclast",
      "phonetic": "/aɪˈkɒn.ə.klæst/",
      "meaning": "打破传统者，偶像破坏者",
      "example": "As an iconoclast, she challenged established norms in art and literature."
    },
    {
      "word": "idiosyncratic",
      "phonetic": "/ˌɪd.i.ə.sɪŋˈkræt.ɪk/",
      "meaning": "独特的，异乎寻常的",
      "example": "The author's idiosyncratic writing style made his work instantly recognizable."
    },
    {
      "word": "ignominious",
      "phonetic": "/ˌɪɡ.nəˈmɪn.i.əs/",
      "meaning": "可耻的，不光彩的",
      "example": "After the ignominious defeat, the team had to rebuild its reputation from scratch."
    },
    {
      "word": "immutable",
      "phonetic": "/ɪˈmjuː.tə.bəl/",
      "meaning": "不可改变的，永恒的",
      "example": "The laws of physics are considered immutable across the universe."
    },
    {
      "word": "impetuous",
      "phonetic": "/ɪmˈpetʃu.əs/",
      "meaning": "冲动的，鲁莽的",
      "example": "His impetuous decision to quit his job without notice caused financial hardship."
    },
    {
      "word": "implacable",
      "phonetic": "/ɪmˈplæk.ə.bəl/",
      "meaning": "不能安抚的，难以平息的",
      "example": "Her implacable hatred for injustice drove her lifelong activism."
    },
    {
      "word": "incisive",
      "phonetic": "/ɪnˈsaɪ.sɪv/",
      "meaning": "敏锐的，一针见血的",
      "example": "The journalist's incisive questioning revealed the truth behind the scandal."
    },
    {
      "word": "incongruous",
      "phonetic": "/ɪnˈkɒŋ.ɡru.əs/",
      "meaning": "不协调的，不相称的",
      "example": "His formal attire looked incongruous at the casual beach party."
    },
    {
      "word": "indigenous",
      "phonetic": "/ɪnˈdɪdʒ.ɪ.nəs/",
      "meaning": "本土的，土著的",
      "example": "The indigenous plants of this region have adapted to arid conditions over millennia."
    },
    {
      "word": "indolent",
      "phonetic": "/ˈɪn.də.lənt/",
      "meaning": "懒惰的，迟钝的",
      "example": "The indolent student rarely completed assignments on time."
    },
    {
      "word": "inexorable",
      "phonetic": "/ɪnˈeks.ər.ə.bəl/",
      "meaning": "不可阻挡的，无情的",
      "example": "The inexorable passage of time eventually heals all wounds."
    },
    {
      "word": "ingenuous",
      "phonetic": "/ɪnˈdʒen.ju.əs/",
      "meaning": "天真无邪的，坦率的",
      "example": "Her ingenuous questions revealed her genuine curiosity about the world."
    },
    {
      "word": "insidious",
      "phonetic": "/ɪnˈsɪd.i.əs/",
      "meaning": "隐伏的，阴险的",
      "example": "The insidious spread of misinformation poses a threat to democratic discourse."
    },
    {
      "word": "insular",
      "phonetic": "/ˈɪnsjʊ.lər/",
      "meaning": "狭隘的，与外界隔绝的",
      "example": "The insular community resisted outside influences for generations."
    },
    {
      "word": "intransigent",
      "phonetic": "/ɪnˈtræn.sɪ.dʒənt/",
      "meaning": "不让步的，不妥协的",
      "example": "The intransigent negotiator refused to make any concessions whatsoever."
    },
    {
      "word": "intractable",
      "phonetic": "/ɪnˈtræk.tə.bəl/",
      "meaning": "棘手的，难对付的",
      "example": "Poverty remains one of the most intractable problems facing modern societies."
    },
    {
      "word": "recalcitrant",
      "phonetic": "/rɪˈkæl.sɪ.trənt/",
      "meaning": "顽抗的，不听话的",
      "example": "The recalcitrant child refused to follow any instructions from the teacher."
    },
    {
      "word": "sanguine",
      "phonetic": "/ˈsæŋ.ɡwɪn/",
      "meaning": "乐观的，满怀希望的",
      "example": "Despite the setbacks, she remained sanguine about the project's eventual success."
    },
    {
      "word": "solipsistic",
      "phonetic": "/ˌsɒl.ɪpˈsɪs.tɪk/",
      "meaning": "唯我论的，以自我为中心的",
      "example": "His solipsistic worldview prevented him from considering others' perspectives."
    },
    {
      "word": "sycophant",
      "phonetic": "/ˈsɪk.ə.fænt/",
      "meaning": "阿谀奉承者，马屁精",
      "example": "The sycophant constantly praised the boss in hopes of gaining favor."
    },
    {
      "word": "temerity",
      "phonetic": "/təˈmer.ə.ti/",
      "meaning": "鲁莽，蛮勇",
      "example": "She had the temerity to challenge the CEO's decision in front of everyone."
    },
    {
      "word": "tenacious",
      "phonetic": "/təˈneɪ.ʃəs/",
      "meaning": "坚韧的，顽强的",
      "example": "His tenacious pursuit of justice inspired many in the community."
    },
    {
      "word": "tenuous",
      "phonetic": "/ˈten.ju.əs/",
      "meaning": "脆弱的，微弱的",
      "example": "The connection between the two events was tenuous at best."
    },
    {
      "word": "terse",
      "phonetic": "/tɜːs/",
      "meaning": "简练的，生硬的",
      "example": "His terse reply indicated that he did not wish to continue the conversation."
    },
    {
      "word": "tirade",
      "phonetic": "/taɪˈreɪd/",
      "meaning": "长篇激烈的演说，斥责",
      "example": "The manager launched into a tirade about missed deadlines and poor performance."
    },
    {
      "word": "totalitarian",
      "phonetic": "/ˌtəʊ.tæl.ɪˈteə.ri.ən/",
      "meaning": "极权主义的",
      "example": "The totalitarian regime suppressed all forms of dissent and free expression."
    },
    {
      "word": "truculent",
      "phonetic": "/ˈtrʌk.jʊ.lənt/",
      "meaning": "好斗的，凶猛的",
      "example": "His truculent demeanor intimidated opponents during debates."
    },
    {
      "word": "ubiquitous",
      "phonetic": "/juːˈbɪk.wɪ.təs/",
      "meaning": "无处不在的",
      "example": "Smartphones have become ubiquitous in modern urban life."
    },
    {
      "word": "unctuous",
      "phonetic": "/ˈʌŋk.tʃu.əs/",
      "meaning": "油腔滑调的，虚情假意的",
      "example": "The salesman's unctuous manner made customers feel uncomfortable."
    },
    {
      "word": "untenable",
      "phonetic": "/ʌnˈten.ə.bəl/",
      "meaning": "站不住脚的，难以维持的",
      "example": "The company's position became untenable after the scandal broke."
    },
    {
      "word": "vacillate",
      "phonetic": "/ˈvæs.ɪ.leɪt/",
      "meaning": "犹豫不决，摇摆不定",
      "example": "She vacillated between accepting the job offer and pursuing further studies."
    },
    {
      "word": "variegated",
      "phonetic": "/ˈvær.ɪ.ɡeɪ.tɪd/",
      "meaning": "斑驳的，多样化的",
      "example": "The variegated leaves of the plant displayed beautiful autumn colors."
    },
    {
      "word": "venerate",
      "phonetic": "/ˈven.ə.reɪt/",
      "meaning": "崇敬，尊敬",
      "example": "Scholars venerate the ancient texts as invaluable sources of wisdom."
    },
    {
      "word": "vexation",
      "phonetic": "/vekˈseɪ.ʃən/",
      "meaning": "烦恼，苦恼",
      "example": "The constant noise from construction was a source of great vexation to residents."
    },
    {
      "word": "vituperative",
      "phonetic": "/vɪˈtjuː.pər.ə.tɪv/",
      "meaning": "辱骂的，责骂的",
      "example": "The vituperative letter contained personal attacks rather than constructive criticism."
    },
    {
      "word": "vociferous",
      "phonetic": "/vəʊˈsɪf.ər.əs/",
      "meaning": "大声疾呼的，喧闹的",
      "example": "Vociferous protests erupted outside the parliament building."
    },
    {
      "word": "whimsical",
      "phonetic": "/ˈwɪm.zɪ.kəl/",
      "meaning": "异想天开的，古怪的",
      "example": "Her whimsical paintings featured flying elephants and dancing trees."
    },
    {
      "word": "zealous",
      "phonetic": "/ˈzel.əs/",
      "meaning": "热心的，狂热的",
      "example": "The zealous advocate worked tirelessly to protect endangered species."
    }
  ]
};

var grammarData = {
  "tenses": {
    "name": "时态",
    "questions": [
      {
        "question": "She ___ to the store yesterday.",
        "options": [
          "goes",
          "went",
          "going",
          "gone"
        ],
        "answer": 1,
        "explanation": "过去时态使用went。"
      },
      {
        "question": "They ___ English for three years by next June.",
        "options": [
          "will study",
          "will have studied",
          "have studied",
          "studied"
        ],
        "answer": 1,
        "explanation": "将来完成时will have studied。"
      },
      {
        "question": "I ___ dinner when you called.",
        "options": [
          "cook",
          "cooked",
          "was cooking",
          "have cooked"
        ],
        "answer": 2,
        "explanation": "过去进行时was cooking。"
      },
      {
        "question": "The train ___ at 9 AM every day.",
        "options": [
          "depart",
          "departs",
          "departing",
          "departed"
        ],
        "answer": 1,
        "explanation": "一般现在时departs表示定期动作。"
      },
      {
        "question": "We ___ this movie before.",
        "options": [
          "see",
          "saw",
          "have seen",
          "had seen"
        ],
        "answer": 2,
        "explanation": "现在完成时have seen。"
      },
      {
        "question": "By the time we arrived, the concert ___.",
        "options": [
          "starts",
          "started",
          "had started",
          "has started"
        ],
        "answer": 2,
        "explanation": "过去完成时had started。"
      },
      {
        "question": "Look! The children ___ in the park.",
        "options": [
          "play",
          "plays",
          "are playing",
          "played"
        ],
        "answer": 2,
        "explanation": "现在进行时are playing。"
      },
      {
        "question": "She ___ to Paris next month.",
        "options": [
          "will travel",
          "travels",
          "traveling",
          "travel"
        ],
        "answer": 0,
        "explanation": "一般将来时will travel。"
      }
    ]
  },
  "articles": {
    "name": "冠词",
    "questions": [
      {
        "question": "She is ___ honest person.",
        "options": [
          "a",
          "an",
          "the",
          "no article"
        ],
        "answer": 1,
        "explanation": "honest以元音音素开头用an。"
      },
      {
        "question": "___ sun rises in the east.",
        "options": [
          "A",
          "An",
          "The",
          "No article"
        ],
        "answer": 2,
        "explanation": "独一无二的事物前用the。"
      },
      {
        "question": "I need ___ umbrella.",
        "options": [
          "a",
          "an",
          "the",
          "no article"
        ],
        "answer": 1,
        "explanation": "umbrella以元音音素开头用an。"
      },
      {
        "question": "He is ___ European.",
        "options": [
          "a",
          "an",
          "the",
          "no article"
        ],
        "answer": 0,
        "explanation": "European发音以辅音/j/开头用a。"
      },
      {
        "question": "___ water is essential for life.",
        "options": [
          "A",
          "An",
          "The",
          "No article"
        ],
        "answer": 3,
        "explanation": "泛指不可数名词前不加冠词。"
      },
      {
        "question": "Can you pass me ___ salt?",
        "options": [
          "a",
          "an",
          "the",
          "no article"
        ],
        "answer": 2,
        "explanation": "特指的事物用the。"
      },
      {
        "question": "She plays ___ piano beautifully.",
        "options": [
          "a",
          "an",
          "the",
          "no article"
        ],
        "answer": 2,
        "explanation": "演奏乐器前用the。"
      },
      {
        "question": "I saw ___ one-eyed man on the street.",
        "options": [
          "a",
          "an",
          "the",
          "no article"
        ],
        "answer": 0,
        "explanation": "one以辅音音素/w/开头用a。"
      }
    ]
  },
  "prepositions": {
    "name": "介词",
    "questions": [
      {
        "question": "The book is ___ the table.",
        "options": [
          "in",
          "on",
          "at",
          "by"
        ],
        "answer": 1,
        "explanation": "on表示在表面上。"
      },
      {
        "question": "She arrived ___ the airport at 6 PM.",
        "options": [
          "in",
          "on",
          "at",
          "to"
        ],
        "answer": 2,
        "explanation": "arrive at表示到达较小地点。"
      },
      {
        "question": "We have been friends ___ childhood.",
        "options": [
          "for",
          "since",
          "from",
          "during"
        ],
        "answer": 1,
        "explanation": "since后接时间点。"
      },
      {
        "question": "He is interested ___ science.",
        "options": [
          "at",
          "on",
          "in",
          "for"
        ],
        "answer": 2,
        "explanation": "be interested in是固定搭配。"
      },
      {
        "question": "The cat jumped ___ the wall.",
        "options": [
          "over",
          "above",
          "on",
          "through"
        ],
        "answer": 0,
        "explanation": "over表示从上方越过。"
      },
      {
        "question": "She is good ___ mathematics.",
        "options": [
          "in",
          "at",
          "on",
          "for"
        ],
        "answer": 1,
        "explanation": "be good at是固定搭配。"
      },
      {
        "question": "He depends ___ his parents for support.",
        "options": [
          "in",
          "on",
          "at",
          "for"
        ],
        "answer": 1,
        "explanation": "depend on是固定搭配。"
      },
      {
        "question": "The meeting is ___ Monday.",
        "options": [
          "in",
          "on",
          "at",
          "by"
        ],
        "answer": 1,
        "explanation": "在星期几前用on。"
      }
    ]
  },
  "conditionals": {
    "name": "条件句",
    "questions": [
      {
        "question": "If it rains, I ___ stay home.",
        "options": [
          "will",
          "would",
          "should",
          "could"
        ],
        "answer": 0,
        "explanation": "第一条件句主句用will。"
      },
      {
        "question": "If I ___ rich, I would travel the world.",
        "options": [
          "am",
          "was",
          "were",
          "be"
        ],
        "answer": 2,
        "explanation": "第二条件句be动词用were。"
      },
      {
        "question": "If I had studied harder, I ___ the exam.",
        "options": [
          "will pass",
          "would pass",
          "would have passed",
          "passed"
        ],
        "answer": 2,
        "explanation": "第三条件句主句用would have+p.p.。"
      },
      {
        "question": "If she calls, tell her I ___ out.",
        "options": [
          "am",
          "was",
          "will be",
          "would be"
        ],
        "answer": 2,
        "explanation": "第一条件句主句用将来时。"
      },
      {
        "question": "If I were you, I ___ accept the offer.",
        "options": [
          "will",
          "would",
          "shall",
          "can"
        ],
        "answer": 1,
        "explanation": "虚拟条件句主句用would。"
      },
      {
        "question": "If he had arrived earlier, he ___ the beginning.",
        "options": [
          "will see",
          "would see",
          "would have seen",
          "saw"
        ],
        "answer": 2,
        "explanation": "第三条件句主句用would have+p.p.。"
      },
      {
        "question": "Unless you ___, you won't pass the test.",
        "options": [
          "study",
          "studied",
          "will study",
          "studying"
        ],
        "answer": 0,
        "explanation": "unless从句用一般现在时。"
      },
      {
        "question": "If she ___ the truth, she would be surprised.",
        "options": [
          "knows",
          "knew",
          "had known",
          "know"
        ],
        "answer": 1,
        "explanation": "第二条件句if从句用过去式。"
      }
    ]
  },
  "passive": {
    "name": "被动语态",
    "questions": [
      {
        "question": "The book ___ by millions of people.",
        "options": [
          "reads",
          "is read",
          "was reading",
          "reading"
        ],
        "answer": 1,
        "explanation": "一般现在时被动：is+过去分词。"
      },
      {
        "question": "The house ___ last year.",
        "options": [
          "built",
          "was built",
          "is built",
          "builds"
        ],
        "answer": 1,
        "explanation": "一般过去时被动：was+过去分词。"
      },
      {
        "question": "The project ___ by next Friday.",
        "options": [
          "will complete",
          "will be completed",
          "completes",
          "completed"
        ],
        "answer": 1,
        "explanation": "将来时被动：will be+过去分词。"
      },
      {
        "question": "The letter ___ already.",
        "options": [
          "has been sent",
          "has sent",
          "sent",
          "sends"
        ],
        "answer": 0,
        "explanation": "现在完成时被动：has been+过去分词。"
      },
      {
        "question": "English ___ in many countries.",
        "options": [
          "speaks",
          "spoke",
          "is spoken",
          "speaking"
        ],
        "answer": 2,
        "explanation": "一般现在时被动表示普遍事实。"
      },
      {
        "question": "The window ___ by the children.",
        "options": [
          "break",
          "broke",
          "was broken",
          "breaking"
        ],
        "answer": 2,
        "explanation": "一般过去时被动。"
      },
      {
        "question": "The cake ___ by my mother right now.",
        "options": [
          "makes",
          "is being made",
          "made",
          "has made"
        ],
        "answer": 1,
        "explanation": "现在进行时被动。"
      },
      {
        "question": "All the tickets ___ before we arrived.",
        "options": [
          "sold",
          "had been sold",
          "have been sold",
          "were selling"
        ],
        "answer": 1,
        "explanation": "过去完成时被动。"
      }
    ]
  },
  "relative": {
    "name": "定语从句",
    "questions": [
      {
        "question": "The man ___ lives next door is a doctor.",
        "options": [
          "who",
          "which",
          "where",
          "whose"
        ],
        "answer": 0,
        "explanation": "先行词是人用who。"
      },
      {
        "question": "The book ___ I bought yesterday is great.",
        "options": [
          "who",
          "which",
          "where",
          "whose"
        ],
        "answer": 1,
        "explanation": "先行词是物用which。"
      },
      {
        "question": "The girl ___ mother is a teacher won the prize.",
        "options": [
          "who",
          "which",
          "where",
          "whose"
        ],
        "answer": 3,
        "explanation": "whose表示所属关系。"
      },
      {
        "question": "This is the place ___ we first met.",
        "options": [
          "who",
          "which",
          "where",
          "whose"
        ],
        "answer": 2,
        "explanation": "先行词是地点用where。"
      },
      {
        "question": "I remember the day ___ we graduated.",
        "options": [
          "who",
          "which",
          "where",
          "when"
        ],
        "answer": 3,
        "explanation": "先行词是时间用when。"
      },
      {
        "question": "The reason ___ she left is still unknown.",
        "options": [
          "who",
          "which",
          "why",
          "whose"
        ],
        "answer": 2,
        "explanation": "先行词是reason用why。"
      },
      {
        "question": "She is the best student ___ I have ever taught.",
        "options": [
          "who",
          "whom",
          "that",
          "which"
        ],
        "answer": 2,
        "explanation": "最高级修饰先行词时用that。"
      },
      {
        "question": "Everything ___ he said was true.",
        "options": [
          "who",
          "which",
          "that",
          "what"
        ],
        "answer": 2,
        "explanation": "不定代词everything作先行词用that。"
      }
    ]
  },
  "reported": {
    "name": "间接引语",
    "questions": [
      {
        "question": "She said that she ___ tired.",
        "options": [
          "is",
          "was",
          "will be",
          "has been"
        ],
        "answer": 1,
        "explanation": "间接引语中is变为was。"
      },
      {
        "question": "He told me he ___ the movie the day before.",
        "options": [
          "sees",
          "saw",
          "had seen",
          "has seen"
        ],
        "answer": 2,
        "explanation": "间接引语中过去时变为过去完成时。"
      },
      {
        "question": "She asked me where I ___.",
        "options": [
          "live",
          "lived",
          "am living",
          "will live"
        ],
        "answer": 1,
        "explanation": "间接疑问句时态后移。"
      },
      {
        "question": "He said he ___ come the next day.",
        "options": [
          "will",
          "would",
          "can",
          "shall"
        ],
        "answer": 1,
        "explanation": "间接引语中will变为would。"
      },
      {
        "question": "The teacher told us ___ make noise.",
        "options": [
          "don't",
          "not to",
          "to not",
          "didn't"
        ],
        "answer": 1,
        "explanation": "tell sb not to do sth。"
      },
      {
        "question": "She asked him if he ___ coffee.",
        "options": [
          "likes",
          "liked",
          "will like",
          "liking"
        ],
        "answer": 1,
        "explanation": "间接一般疑问句时态后移。"
      },
      {
        "question": "They said they ___ working then.",
        "options": [
          "are",
          "were",
          "have been",
          "will be"
        ],
        "answer": 1,
        "explanation": "间接引语中are变为were。"
      },
      {
        "question": "He asked her what time it ___.",
        "options": [
          "is",
          "was",
          "has been",
          "will be"
        ],
        "answer": 1,
        "explanation": "间接引语中is变为was。"
      }
    ]
  },
  "subjunctive": {
    "name": "虚拟语气",
    "questions": [
      {
        "question": "I wish I ___ a bird.",
        "options": [
          "am",
          "was",
          "were",
          "be"
        ],
        "answer": 2,
        "explanation": "wish后be动词用were。"
      },
      {
        "question": "It is essential that he ___ on time.",
        "options": [
          "is",
          "be",
          "was",
          "were"
        ],
        "answer": 1,
        "explanation": "It is essential that后用动词原形。"
      },
      {
        "question": "If only I ___ more careful!",
        "options": [
          "am",
          "was",
          "were",
          "had been"
        ],
        "answer": 3,
        "explanation": "If only对过去遗憾用过去完成时。"
      },
      {
        "question": "She suggested that he ___ a doctor.",
        "options": [
          "sees",
          "saw",
          "see",
          "seeing"
        ],
        "answer": 2,
        "explanation": "suggest后用动词原形。"
      },
      {
        "question": "I'd rather you ___ tomorrow.",
        "options": [
          "come",
          "came",
          "coming",
          "to come"
        ],
        "answer": 1,
        "explanation": "would rather后用过去式。"
      },
      {
        "question": "It's time we ___ home.",
        "options": [
          "go",
          "went",
          "going",
          "gone"
        ],
        "answer": 1,
        "explanation": "It's time后用过去式。"
      },
      {
        "question": "The doctor recommended that she ___ more rest.",
        "options": [
          "gets",
          "got",
          "get",
          "getting"
        ],
        "answer": 2,
        "explanation": "recommend后用动词原形。"
      },
      {
        "question": "He insisted that he ___ innocent.",
        "options": [
          "is",
          "be",
          "was",
          "were"
        ],
        "answer": 2,
        "explanation": "insist说事实时用陈述语气。"
      }
    ]
  }
};

var listeningData = [
  {
    "sentence": "The quick brown fox jumps over the lazy dog.",
    "meaning": "那只敏捷的棕色狐狸跳过了那只懒狗。"
  },
  {
    "sentence": "She sells seashells by the seashore.",
    "meaning": "她在海边卖贝壳。"
  },
  {
    "sentence": "I have been studying English for five years.",
    "meaning": "我已经学英语五年了。"
  },
  {
    "sentence": "Could you please tell me the way to the nearest station?",
    "meaning": "你能告诉我去最近车站的路吗？"
  },
  {
    "sentence": "The weather is getting warmer as spring approaches.",
    "meaning": "随着春天的临近，天气越来越暖和了。"
  },
  {
    "sentence": "He always drinks a cup of coffee before going to work.",
    "meaning": "他上班前总是喝一杯咖啡。"
  },
  {
    "sentence": "We should protect the environment for future generations.",
    "meaning": "我们应该为后代保护环境。"
  },
  {
    "sentence": "The children are playing happily in the garden.",
    "meaning": "孩子们正在花园里快乐地玩耍。"
  },
  {
    "sentence": "She has never been to Japan, but she would love to visit someday.",
    "meaning": "她从未去过日本，但她很希望有一天能去。"
  },
  {
    "sentence": "If I had more time, I would learn to play the piano.",
    "meaning": "如果我有更多时间，我会学弹钢琴。"
  },
  {
    "sentence": "The museum is open from nine in the morning until five in the afternoon.",
    "meaning": "博物馆从早上九点开放到下午五点。"
  },
  {
    "sentence": "Reading books regularly can improve your vocabulary and knowledge.",
    "meaning": "经常读书可以提高你的词汇量和知识。"
  },
  {
    "sentence": "The scientist conducted several experiments to prove her theory.",
    "meaning": "那位科学家进行了几次实验来证明她的理论。"
  },
  {
    "sentence": "He was so tired that he fell asleep immediately.",
    "meaning": "他太累了，以至于立刻就睡着了。"
  },
  {
    "sentence": "The government announced a new policy to reduce carbon emissions.",
    "meaning": "政府宣布了一项减少碳排放的新政策。"
  },
  {
    "sentence": "She recommended that restaurant to all her friends.",
    "meaning": "她向所有朋友推荐了那家餐厅。"
  },
  {
    "sentence": "The students were asked to complete the assignment by Friday.",
    "meaning": "学生们被要求在周五前完成作业。"
  },
  {
    "sentence": "Despite the difficulties, they managed to finish the project on time.",
    "meaning": "尽管有困难，他们还是按时完成了项目。"
  },
  {
    "sentence": "The concert was so popular that all tickets were sold out in an hour.",
    "meaning": "音乐会非常受欢迎，所有门票在一小时内售罄。"
  },
  {
    "sentence": "He explained the concept in a way that everyone could understand.",
    "meaning": "他用一种每个人都能理解的方式解释了这个概念。"
  },
  {
    "sentence": "Technology has significantly changed the way we communicate with each other.",
    "meaning": "技术已经显著改变了我们相互交流的方式。"
  },
  {
    "sentence": "The teacher encouraged her students to think critically about the issue.",
    "meaning": "老师鼓励学生们对这个议题进行批判性思考。"
  },
  {
    "sentence": "She has been working at that company since she graduated from university.",
    "meaning": "她从大学毕业后一直在那家公司工作。"
  },
  {
    "sentence": "The book that I borrowed from the library is due next Monday.",
    "meaning": "我从图书馆借的那本书下周一到期。"
  },
  {
    "sentence": "I would appreciate it if you could help me with this problem.",
    "meaning": "如果你能帮我解决这个问题，我将不胜感激。"
  },
  {
    "sentence": "The old building was renovated and turned into a modern art gallery.",
    "meaning": "那栋旧建筑被翻新并变成了一个现代艺术画廊。"
  },
  {
    "sentence": "He is not only intelligent but also very hardworking and determined.",
    "meaning": "他不仅聪明，而且非常勤奋和坚定。"
  },
  {
    "sentence": "The research indicates that regular exercise can reduce stress and anxiety.",
    "meaning": "研究表明，经常运动可以减少压力和焦虑。"
  },
  {
    "sentence": "We need to make a decision before the deadline approaches.",
    "meaning": "我们需要在截止日期临近之前做出决定。"
  },
  {
    "sentence": "The opportunity to study abroad was a life-changing experience for her.",
    "meaning": "出国留学的机会对她来说是一次改变人生的经历。"
  }
];

var phrasalVerbsData = [
  {
    "phrase": "look up",
    "meaning": "查找",
    "example": "You should look up new words in a dictionary."
  },
  {
    "phrase": "give up",
    "meaning": "放弃",
    "example": "Don't give up, you can do it!"
  },
  {
    "phrase": "take off",
    "meaning": "起飞；脱下",
    "example": "The plane will take off in ten minutes."
  },
  {
    "phrase": "put on",
    "meaning": "穿上",
    "example": "Put on your coat, it's cold outside."
  },
  {
    "phrase": "turn on",
    "meaning": "打开",
    "example": "Please turn on the lights."
  },
  {
    "phrase": "turn off",
    "meaning": "关闭",
    "example": "Don't forget to turn off the TV before bed."
  },
  {
    "phrase": "pick up",
    "meaning": "捡起；接人",
    "example": "I'll pick you up at the airport."
  },
  {
    "phrase": "get up",
    "meaning": "起床",
    "example": "I usually get up at 6 AM."
  },
  {
    "phrase": "go on",
    "meaning": "继续",
    "example": "Please go on with your story."
  },
  {
    "phrase": "come across",
    "meaning": "偶然遇见",
    "example": "I came across an old friend at the supermarket."
  },
  {
    "phrase": "break down",
    "meaning": "出故障；崩溃",
    "example": "My car broke down on the highway."
  },
  {
    "phrase": "bring up",
    "meaning": "提出；抚养",
    "example": "She brought up an interesting point during the meeting."
  },
  {
    "phrase": "call off",
    "meaning": "取消",
    "example": "They had to call off the game due to rain."
  },
  {
    "phrase": "carry out",
    "meaning": "执行；实施",
    "example": "The team carried out the experiment successfully."
  },
  {
    "phrase": "figure out",
    "meaning": "想出；理解",
    "example": "I finally figured out the solution to the problem."
  },
  {
    "phrase": "get along",
    "meaning": "相处",
    "example": "They get along well with each other."
  },
  {
    "phrase": "give in",
    "meaning": "屈服；让步",
    "example": "He finally gave in to their demands."
  },
  {
    "phrase": "hang out",
    "meaning": "闲逛",
    "example": "We like to hang out at the coffee shop."
  },
  {
    "phrase": "look forward to",
    "meaning": "期待",
    "example": "I look forward to hearing from you."
  },
  {
    "phrase": "make up",
    "meaning": "编造；化妆",
    "example": "She made up an excuse for being late."
  },
  {
    "phrase": "pass away",
    "meaning": "去世",
    "example": "His grandfather passed away last year."
  },
  {
    "phrase": "put off",
    "meaning": "推迟",
    "example": "Don't put off until tomorrow what you can do today."
  },
  {
    "phrase": "run into",
    "meaning": "偶遇",
    "example": "I ran into my teacher at the mall."
  },
  {
    "phrase": "set up",
    "meaning": "建立；设置",
    "example": "They set up a new company last year."
  },
  {
    "phrase": "take over",
    "meaning": "接管",
    "example": "She will take over as manager next month."
  },
  {
    "phrase": "think over",
    "meaning": "仔细考虑",
    "example": "I need to think over your proposal."
  },
  {
    "phrase": "try on",
    "meaning": "试穿",
    "example": "Can I try on this dress?"
  },
  {
    "phrase": "work out",
    "meaning": "锻炼；解决",
    "example": "I work out at the gym three times a week."
  },
  {
    "phrase": "write down",
    "meaning": "写下来",
    "example": "Please write down your phone number."
  },
  {
    "phrase": "look after",
    "meaning": "照顾",
    "example": "She looks after her younger brother after school."
  }
];

var idiomsData = [
  {
    "idiom": "break the ice",
    "meaning": "打破僵局",
    "example": "He told a joke to break the ice at the party."
  },
  {
    "idiom": "hit the nail on the head",
    "meaning": "一针见血",
    "example": "Your analysis really hit the nail on the head."
  },
  {
    "idiom": "piece of cake",
    "meaning": "小菜一碟",
    "example": "The exam was a piece of cake."
  },
  {
    "idiom": "raining cats and dogs",
    "meaning": "倾盆大雨",
    "example": "It's raining cats and dogs outside."
  },
  {
    "idiom": "burn the midnight oil",
    "meaning": "熬夜学习/工作",
    "example": "She burned the midnight oil to finish her thesis."
  },
  {
    "idiom": "a blessing in disguise",
    "meaning": "因祸得福",
    "example": "Losing that job was a blessing in disguise."
  },
  {
    "idiom": "beat around the bush",
    "meaning": "拐弯抹角",
    "example": "Stop beating around the bush and tell me the truth."
  },
  {
    "idiom": "bite the bullet",
    "meaning": "咬牙面对",
    "example": "I have to bite the bullet and go to the dentist."
  },
  {
    "idiom": "call it a day",
    "meaning": "今天到此为止",
    "example": "We've worked enough, let's call it a day."
  },
  {
    "idiom": "cut corners",
    "meaning": "偷工减料",
    "example": "Don't cut corners when building a house."
  },
  {
    "idiom": "devil's advocate",
    "meaning": "唱反调的人",
    "example": "I'll play devil's advocate to test your argument."
  },
  {
    "idiom": "elephant in the room",
    "meaning": "显而易见但被回避的问题",
    "example": "Let's address the elephant in the room."
  },
  {
    "idiom": "let the cat out of the bag",
    "meaning": "泄露秘密",
    "example": "She let the cat out of the bag about the surprise party."
  },
  {
    "idiom": "once in a blue moon",
    "meaning": "千载难逢",
    "example": "He visits us once in a blue moon."
  },
  {
    "idiom": "spill the beans",
    "meaning": "说漏嘴",
    "example": "Don't spill the beans about the project."
  },
  {
    "idiom": "under the weather",
    "meaning": "身体不适",
    "example": "I'm feeling under the weather today."
  },
  {
    "idiom": "when pigs fly",
    "meaning": "不可能的事",
    "example": "I'll clean my room when pigs fly."
  },
  {
    "idiom": "cost an arm and a leg",
    "meaning": "非常昂贵",
    "example": "That car costs an arm and a leg."
  },
  {
    "idiom": "cry over spilt milk",
    "meaning": "后悔无用",
    "example": "There's no use crying over spilt milk."
  },
  {
    "idiom": "the ball is in your court",
    "meaning": "轮到你决定了",
    "example": "I've made my offer, the ball is in your court."
  },
  {
    "idiom": "add insult to injury",
    "meaning": "雪上加霜",
    "example": "He lost his wallet, and to add insult to injury, he got a parking ticket."
  },
  {
    "idiom": "barking up the wrong tree",
    "meaning": "找错对象",
    "example": "If you think I stole it, you're barking up the wrong tree."
  },
  {
    "idiom": "a penny for your thoughts",
    "meaning": "你在想什么",
    "example": "You look thoughtful, a penny for your thoughts?"
  },
  {
    "idiom": "back to the drawing board",
    "meaning": "从头开始",
    "example": "The plan failed, so it's back to the drawing board."
  },
  {
    "idiom": "best of both worlds",
    "meaning": "两全其美",
    "example": "Working from home gives you the best of both worlds."
  },
  {
    "idiom": "by the skin of your teeth",
    "meaning": "勉强",
    "example": "He passed the exam by the skin of his teeth."
  },
  {
    "idiom": "curiosity killed the cat",
    "meaning": "好奇心害死猫",
    "example": "Don't ask too many questions, curiosity killed the cat."
  },
  {
    "idiom": "every cloud has a silver lining",
    "meaning": "黑暗中总有一丝光明",
    "example": "Don't worry, every cloud has a silver lining."
  },
  {
    "idiom": "give the cold shoulder",
    "meaning": "冷落",
    "example": "She gave him the cold shoulder at the party."
  },
  {
    "idiom": "hit the sack",
    "meaning": "睡觉",
    "example": "I'm tired, I think I'll hit the sack early tonight."
  }
];

var readingData = {
  "easy": [
    {
      "title": "My Daily Routine",
      "passage": "My name is Tom. I wake up at 7 o'clock every morning. First, I brush my teeth and wash my face. Then I eat breakfast. I usually have toast and milk for breakfast. After breakfast, I go to school. I walk to school because it is not far from my home. School starts at 8:30. I have lunch at school at 12 o'clock. In the afternoon, I finish school at 3:30. After school, I do my homework and then play with my friends. I eat dinner with my family at 6 o'clock. Before bed, I read a book for 30 minutes. I go to bed at 9 o'clock. I like my daily routine because it helps me stay organized.",
      "questions": [
        {
          "question": "What time does Tom wake up?",
          "options": [
            "6 o'clock",
            "7 o'clock",
            "8 o'clock",
            "9 o'clock"
          ],
          "answer": 1
        },
        {
          "question": "What does Tom usually have for breakfast?",
          "options": [
            "Eggs and bacon",
            "Rice and soup",
            "Toast and milk",
            "Cereal and juice"
          ],
          "answer": 2
        },
        {
          "question": "How does Tom go to school?",
          "options": [
            "By bus",
            "By bike",
            "By car",
            "On foot"
          ],
          "answer": 3
        },
        {
          "question": "What does Tom do before bed?",
          "options": [
            "Watches TV",
            "Plays games",
            "Reads a book",
            "Listens to music"
          ],
          "answer": 2
        }
      ]
    },
    {
      "title": "A Visit to the Zoo",
      "passage": "Last Saturday, my family went to the zoo. It was a sunny day. We arrived at the zoo at 10 in the morning. First, we saw the lions. They were sleeping under a tree. Then we visited the monkeys. The monkeys were very funny. They jumped from tree to tree and played with each other. My little sister liked the pandas the most. The pandas were eating bamboo. We also saw elephants, giraffes, and zebras. The elephants were very big. The giraffes had long necks. At lunchtime, we had a picnic near the lake. We ate sandwiches and fruit. After lunch, we watched a bird show. The birds could do many tricks. We went home at 4 in the afternoon. It was a wonderful day.",
      "questions": [
        {
          "question": "When did the family go to the zoo?",
          "options": [
            "Last Sunday",
            "Last Saturday",
            "Last Friday",
            "Last Monday"
          ],
          "answer": 1
        },
        {
          "question": "What were the lions doing?",
          "options": [
            "Eating",
            "Playing",
            "Sleeping",
            "Running"
          ],
          "answer": 2
        },
        {
          "question": "What did the pandas eat?",
          "options": [
            "Fruits",
            "Bamboo",
            "Fish",
            "Grass"
          ],
          "answer": 1
        },
        {
          "question": "What time did they go home?",
          "options": [
            "2 PM",
            "3 PM",
            "4 PM",
            "5 PM"
          ],
          "answer": 2
        }
      ]
    },
    {
      "title": "The Four Seasons",
      "passage": "There are four seasons in a year: spring, summer, autumn, and winter. In spring, the weather gets warmer and flowers begin to bloom. Many animals wake up from their winter sleep. People like to plant gardens in spring. Summer is the hottest season. The days are long and the nights are short. Children love summer because they have a long vacation from school. People go swimming and have picnics. In autumn, the leaves change color. They turn red, orange, and yellow. The weather becomes cooler. Farmers harvest their crops in autumn. Winter is the coldest season. It snows in many places. People wear warm clothes like coats, scarves, and gloves. Children like to make snowmen and go skiing. Each season has its own beauty.",
      "questions": [
        {
          "question": "What happens in spring?",
          "options": [
            "Leaves fall",
            "Flowers bloom",
            "It snows",
            "Crops are harvested"
          ],
          "answer": 1
        },
        {
          "question": "Why do children love summer?",
          "options": [
            "They can ski",
            "They have a long vacation",
            "They see snow",
            "They plant gardens"
          ],
          "answer": 1
        },
        {
          "question": "What color do leaves turn in autumn?",
          "options": [
            "Green and blue",
            "Red, orange, and yellow",
            "White and gray",
            "Pink and purple"
          ],
          "answer": 1
        },
        {
          "question": "What do children like to do in winter?",
          "options": [
            "Swim",
            "Plant flowers",
            "Make snowmen",
            "Have picnics"
          ],
          "answer": 2
        }
      ]
    }
  ],
  "medium": [
    {
      "title": "The History of Coffee",
      "passage": "Coffee is one of the most popular beverages in the world. The history of coffee dates back to the 9th century in Ethiopia. According to legend, a goat herder named Kaldi noticed that his goats became very energetic after eating berries from a certain tree. He tried the berries himself and felt energized. Word about these magical berries spread to monasteries, where monks used them to stay awake during long prayer sessions. By the 15th century, coffee was being grown in Yemen and traded across the Arab world. Coffee houses became popular gathering places where people discussed politics, played games, and listened to music. In the 17th century, coffee was introduced to Europe. Some people were suspicious of this new drink. However, Pope Clement VIII tasted coffee and gave it his approval. Coffee houses quickly spread across Europe, becoming centers of social activity. Today, coffee is grown in more than 70 countries and is the second most traded commodity in the world after oil.",
      "questions": [
        {
          "question": "Where did coffee originate?",
          "options": [
            "Yemen",
            "Ethiopia",
            "Brazil",
            "Turkey"
          ],
          "answer": 1
        },
        {
          "question": "Who first discovered the effects of coffee berries?",
          "options": [
            "A monk",
            "A trader",
            "A goat herder",
            "A king"
          ],
          "answer": 2
        },
        {
          "question": "When was coffee introduced to Europe?",
          "options": [
            "9th century",
            "15th century",
            "17th century",
            "19th century"
          ],
          "answer": 2
        },
        {
          "question": "What is coffee's ranking in world trade?",
          "options": [
            "First",
            "Second",
            "Third",
            "Fourth"
          ],
          "answer": 1
        }
      ]
    },
    {
      "title": "Digital Privacy in the Modern Age",
      "passage": "In today's digital world, privacy has become a major concern for many people. Every time we use the internet, we leave digital footprints. Websites track our browsing habits, social media platforms collect our personal information, and mobile apps access our location data. Companies use this data to create detailed profiles of users and show them targeted advertisements. While some people do not mind this tracking, others are deeply concerned about how their personal information is being used. Data breaches have become increasingly common, exposing millions of people's sensitive information to hackers. Governments around the world are trying to address these concerns through legislation. The European Union's General Data Protection Regulation (GDPR) is one of the most comprehensive privacy laws in the world. It gives people more control over their personal data and requires companies to be transparent about how they use it. Despite these efforts, protecting digital privacy remains an ongoing challenge. Experts recommend using strong passwords, enabling two-factor authentication, and being careful about what information we share online.",
      "questions": [
        {
          "question": "What do companies use collected data for?",
          "options": [
            "Improving services",
            "Targeted advertisements",
            "Government reports",
            "Academic research"
          ],
          "answer": 1
        },
        {
          "question": "What does GDPR stand for?",
          "options": [
            "General Data Processing Rules",
            "Global Digital Privacy Regulation",
            "General Data Protection Regulation",
            "Governmental Data Privacy Requirement"
          ],
          "answer": 2
        },
        {
          "question": "Which is NOT a recommended privacy practice?",
          "options": [
            "Using strong passwords",
            "Sharing all information",
            "Enabling two-factor authentication",
            "Being careful with shared information"
          ],
          "answer": 1
        },
        {
          "question": "What has become increasingly common?",
          "options": [
            "Privacy laws",
            "Data breaches",
            "Social media",
            "Digital footprints"
          ],
          "answer": 1
        }
      ]
    },
    {
      "title": "The Art of Learning a Language",
      "passage": "Learning a new language is one of the most rewarding experiences a person can have. It opens doors to new cultures, friendships, and career opportunities. However, it is also one of the most challenging endeavors. Research shows that the best way to learn a language is through immersion, where learners surround themselves with the target language as much as possible. This can include watching movies, listening to music, reading books, and speaking with native speakers. Consistency is key to language learning success. Studies suggest that studying for 30 minutes every day is more effective than studying for three hours once a week. Making mistakes is an essential part of the learning process. Many learners are afraid of making errors, but experienced language teachers encourage their students to speak even if they are not perfect. Technology has made language learning more accessible than ever. Apps, online courses, and video chat platforms allow people to learn and practice languages from the comfort of their homes. The most successful language learners are those who stay motivated, set clear goals, and enjoy the journey of discovery.",
      "questions": [
        {
          "question": "What does research say is the best way to learn a language?",
          "options": [
            "Memorizing grammar rules",
            "Immersion",
            "Taking tests",
            "Reading textbooks"
          ],
          "answer": 1
        },
        {
          "question": "How much daily study time is recommended?",
          "options": [
            "10 minutes",
            "30 minutes",
            "1 hour",
            "3 hours"
          ],
          "answer": 1
        },
        {
          "question": "What should learners not be afraid of?",
          "options": [
            "Speaking",
            "Making mistakes",
            "Reading",
            "Listening"
          ],
          "answer": 1
        },
        {
          "question": "What is key to language learning success?",
          "options": [
            "Intelligence",
            "Money",
            "Consistency",
            "Talent"
          ],
          "answer": 2
        }
      ]
    }
  ],
  "hard": [
    {
      "title": "The Quantum Computing Revolution",
      "passage": "Quantum computing represents a paradigm shift in how we process information. Unlike classical computers that use bits representing either 0 or 1, quantum computers use quantum bits or qubits, which can exist in multiple states simultaneously through a phenomenon known as superposition. This property, combined with entanglement, where qubits become interconnected regardless of physical distance, allows quantum computers to process vast amounts of data in parallel. The implications are profound. In cryptography, quantum computers could theoretically break many of the encryption systems that currently protect our digital infrastructure. This has prompted a race to develop quantum-resistant encryption algorithms. In pharmaceutical research, quantum computers could simulate molecular interactions with unprecedented accuracy, potentially accelerating drug discovery by years. In optimization problems, from supply chain management to financial portfolio optimization, quantum algorithms could find solutions that would take classical computers millennia to compute. However, significant challenges remain. Quantum states are extremely fragile and susceptible to environmental interference, a problem known as decoherence. Current quantum computers require near absolute zero temperatures to operate and still produce errors at rates that limit practical applications. Companies like IBM, Google, and numerous startups are investing billions in quantum research. Google claimed quantum supremacy in 2019 when its Sycamore processor performed a calculation in 200 seconds that would have taken the world's fastest supercomputer 10,000 years.",
      "questions": [
        {
          "question": "What is the fundamental difference between classical and quantum computers?",
          "options": [
            "Speed of processing",
            "The way information is represented",
            "Physical size",
            "Cost of manufacturing"
          ],
          "answer": 1
        },
        {
          "question": "What is decoherence?",
          "options": [
            "A type of quantum algorithm",
            "Environmental interference with quantum states",
            "A method of error correction",
            "A way to increase qubit count"
          ],
          "answer": 1
        },
        {
          "question": "What did Google claim in 2019?",
          "options": [
            "Building the first quantum computer",
            "Quantum supremacy",
            "Commercial quantum applications",
            "Room temperature quantum computing"
          ],
          "answer": 1
        },
        {
          "question": "How could quantum computers impact drug discovery?",
          "options": [
            "By reducing costs only",
            "By simulating molecular interactions accurately",
            "By replacing clinical trials",
            "By manufacturing drugs directly"
          ],
          "answer": 1
        }
      ]
    },
    {
      "title": "The Societal Impact of Artificial Intelligence",
      "passage": "Artificial intelligence is rapidly transforming nearly every aspect of modern society, from healthcare and education to transportation and entertainment. The capabilities of AI systems have grown exponentially in recent years, driven by advances in machine learning, particularly deep learning neural networks. In healthcare, AI algorithms can now detect certain diseases from medical imaging with accuracy that matches or exceeds that of human specialists. In education, adaptive learning platforms use AI to personalize instruction for each student's needs and pace. Autonomous vehicles promise to reduce traffic accidents caused by human error, which account for approximately 94 percent of all crashes according to the National Highway Traffic Safety Administration. However, the proliferation of AI raises profound ethical and societal questions. Algorithmic bias has emerged as a significant concern, as AI systems trained on historical data can perpetuate and amplify existing social inequalities. The economic implications are equally concerning. The World Economic Forum estimates that AI could displace 85 million jobs by 2025 while creating 97 million new ones, but the transition could be painful for many workers. Privacy concerns are paramount as AI systems require enormous amounts of personal data to function effectively. The European Union has proposed the AI Act, which would classify AI systems by risk level and impose stricter requirements on high-risk applications.",
      "questions": [
        {
          "question": "What percentage of traffic accidents are caused by human error?",
          "options": [
            "50%",
            "75%",
            "85%",
            "94%"
          ],
          "answer": 3
        },
        {
          "question": "What is algorithmic bias?",
          "options": [
            "When algorithms are too complex",
            "When AI systems perpetuate social inequalities",
            "When AI runs slowly",
            "When AI needs too much data"
          ],
          "answer": 1
        },
        {
          "question": "How many jobs does the WEF estimate AI could displace by 2025?",
          "options": [
            "50 million",
            "75 million",
            "85 million",
            "100 million"
          ],
          "answer": 2
        },
        {
          "question": "What approach has the EU proposed for AI regulation?",
          "options": [
            "Banning AI completely",
            "Classifying AI by risk level",
            "Letting companies self-regulate",
            "Only regulating military AI"
          ],
          "answer": 1
        }
      ]
    },
    {
      "title": "The Philosophy of Consciousness",
      "passage": "The nature of consciousness remains one of the most perplexing problems in philosophy and science. Despite remarkable advances in neuroscience and cognitive science, we still lack a comprehensive theory explaining how subjective experience arises from physical processes in the brain. This gap is often referred to as the hard problem of consciousness, a term coined by philosopher David Chalmers in 1995. The hard problem contrasts with the easy problems of consciousness, which involve explaining cognitive functions such as attention, memory, and the ability to discriminate stimuli. Various philosophical positions have been proposed to address this question. Physicalism holds that consciousness is entirely a product of physical processes. Dualism, dating back to Descartes, maintains that mind and body are fundamentally different substances. Panpsychism suggests that consciousness is a fundamental feature of the universe, present to some degree in all matter. Functionalism argues that mental states are defined by their functional roles rather than their physical substrate, implying that consciousness could theoretically arise in non-biological systems such as computers. Integrated Information Theory (IIT), developed by neuroscientist Giulio Tononi, proposes that consciousness corresponds to a specific structure with high integrated information measured as phi. Global Workspace Theory, championed by Bernard Baars, suggests that consciousness arises when information is broadcast widely across the brain. Each of these theories offers insights but also faces significant challenges.",
      "questions": [
        {
          "question": "Who coined the term hard problem of consciousness?",
          "options": [
            "Descartes",
            "David Chalmers",
            "Giulio Tononi",
            "Bernard Baars"
          ],
          "answer": 1
        },
        {
          "question": "What does panpsychism suggest?",
          "options": [
            "Consciousness is purely physical",
            "Mind and body are separate",
            "Consciousness is universal in all matter",
            "Consciousness is an illusion"
          ],
          "answer": 2
        },
        {
          "question": "What does IIT measure consciousness as?",
          "options": [
            "Theta",
            "Phi",
            "Omega",
            "Delta"
          ],
          "answer": 1
        },
        {
          "question": "What does functionalism imply about consciousness?",
          "options": [
            "It requires a biological brain",
            "It could arise in non-biological systems",
            "It is an illusion",
            "It cannot be studied scientifically"
          ],
          "answer": 1
        }
      ]
    }
  ]
};

var writingPrompts = [
  {
    "prompt": "Write a paragraph about your favorite hobby and why you enjoy it.",
    "tips": "Use descriptive language. Include specific examples. Explain your feelings.",
    "minWords": 60
  },
  {
    "prompt": "Describe a memorable trip you have taken. Where did you go and what did you do?",
    "tips": "Use past tenses. Include sensory details. Describe your emotions.",
    "minWords": 80
  },
  {
    "prompt": "Write about a person who has influenced your life significantly.",
    "tips": "Give specific examples of their influence. Use anecdotes. Express gratitude.",
    "minWords": 80
  },
  {
    "prompt": "Discuss the advantages and disadvantages of learning online versus in a classroom.",
    "tips": "Present balanced arguments. Use transition words. Give concrete examples.",
    "minWords": 100
  },
  {
    "prompt": "Write a letter to your future self, describing your current goals and dreams.",
    "tips": "Use future tenses for predictions. Be personal and reflective. Set clear goals.",
    "minWords": 80
  },
  {
    "prompt": "Describe your ideal weekend. What would you do and who would you spend it with?",
    "tips": "Use conditional sentences. Be descriptive. Include varied activities.",
    "minWords": 60
  },
  {
    "prompt": "Write about a challenge you have overcome and what you learned from it.",
    "tips": "Use narrative structure. Reflect on personal growth. Be honest and specific.",
    "minWords": 80
  },
  {
    "prompt": "Discuss whether technology has made our lives better or worse.",
    "tips": "Present both sides. Use specific examples. Conclude with your opinion.",
    "minWords": 100
  },
  {
    "prompt": "Write a review of a book, movie, or TV show you recently enjoyed.",
    "tips": "Include a brief summary. Give your opinion with reasons. Recommend or not.",
    "minWords": 80
  },
  {
    "prompt": "Describe a tradition or festival that is important in your culture.",
    "tips": "Explain the history. Describe activities. Share personal experiences.",
    "minWords": 80
  },
  {
    "prompt": "Write about what you think the world will be like in 50 years.",
    "tips": "Use future tenses. Make predictions based on current trends. Be creative.",
    "minWords": 100
  },
  {
    "prompt": "Explain why learning a foreign language is important.",
    "tips": "Give multiple reasons. Use examples from your experience. Appeal to logic.",
    "minWords": 80
  },
  {
    "prompt": "Write about a skill you would like to learn and why.",
    "tips": "Explain your motivation. Describe how you would learn it. Discuss challenges.",
    "minWords": 60
  },
  {
    "prompt": "Describe your hometown to someone who has never been there.",
    "tips": "Use descriptive adjectives. Mention landmarks. Share personal connections.",
    "minWords": 80
  },
  {
    "prompt": "Write about the importance of friendship in our lives.",
    "tips": "Use personal anecdotes. Discuss different types of friendships. Be reflective.",
    "minWords": 80
  },
  {
    "prompt": "Discuss whether students should have homework.",
    "tips": "Present both sides. Support with evidence. State your conclusion clearly.",
    "minWords": 100
  },
  {
    "prompt": "Write about an invention that has changed the world.",
    "tips": "Describe the invention. Explain its impact. Discuss positive and negative effects.",
    "minWords": 80
  },
  {
    "prompt": "Describe a time when you helped someone or someone helped you.",
    "tips": "Use narrative structure. Include dialogue if possible. Reflect on the experience.",
    "minWords": 60
  },
  {
    "prompt": "Write about your favorite season and what makes it special.",
    "tips": "Use sensory language. Compare with other seasons. Include personal memories.",
    "minWords": 60
  },
  {
    "prompt": "Discuss the role of social media in modern communication.",
    "tips": "Cover benefits and drawbacks. Use statistics if possible. Give your opinion.",
    "minWords": 100
  },
  {
    "prompt": "Write a short story that begins with It was a dark and stormy night.",
    "tips": "Build suspense. Use vivid descriptions. Include a twist or surprise ending.",
    "minWords": 120
  },
  {
    "prompt": "Explain how to prepare your favorite meal, step by step.",
    "tips": "Use imperative mood. Include specific measurements. Add personal tips.",
    "minWords": 60
  },
  {
    "prompt": "Write about a place you dream of visiting someday.",
    "tips": "Research the destination. Explain why it appeals to you. Describe what you would do there.",
    "minWords": 80
  },
  {
    "prompt": "Discuss whether money can buy happiness.",
    "tips": "Present arguments for both sides. Use examples. Share your personal view.",
    "minWords": 100
  }
];

var levelTestData = [
  {
    "section": "Grammar",
    "question": "She ___ to music when I called her.",
    "options": [
      "listens",
      "listened",
      "was listening",
      "has listened"
    ],
    "answer": 2
  },
  {
    "section": "Grammar",
    "question": "If I ___ you, I would accept the job offer.",
    "options": [
      "am",
      "was",
      "were",
      "be"
    ],
    "answer": 2
  },
  {
    "section": "Grammar",
    "question": "The report ___ by the manager yesterday.",
    "options": [
      "approved",
      "was approved",
      "is approved",
      "approves"
    ],
    "answer": 1
  },
  {
    "section": "Grammar",
    "question": "He asked me where I ___.",
    "options": [
      "live",
      "lived",
      "am living",
      "will live"
    ],
    "answer": 1
  },
  {
    "section": "Grammar",
    "question": "By next year, I ___ from university.",
    "options": [
      "graduate",
      "will graduate",
      "will have graduated",
      "have graduated"
    ],
    "answer": 2
  },
  {
    "section": "Grammar",
    "question": "She suggested that he ___ more careful.",
    "options": [
      "is",
      "was",
      "be",
      "were"
    ],
    "answer": 2
  },
  {
    "section": "Grammar",
    "question": "The man ___ daughter won the prize is a teacher.",
    "options": [
      "who",
      "which",
      "whose",
      "whom"
    ],
    "answer": 2
  },
  {
    "section": "Grammar",
    "question": "___ interesting the movie was!",
    "options": [
      "What",
      "What a",
      "How",
      "How a"
    ],
    "answer": 2
  },
  {
    "section": "Vocabulary",
    "question": "The synonym of beautiful is:",
    "options": [
      "ugly",
      "gorgeous",
      "terrible",
      "boring"
    ],
    "answer": 1
  },
  {
    "section": "Vocabulary",
    "question": "The antonym of ancient is:",
    "options": [
      "old",
      "modern",
      "historical",
      "traditional"
    ],
    "answer": 1
  },
  {
    "section": "Vocabulary",
    "question": "What does ubiquitous mean?",
    "options": [
      "rare",
      "present everywhere",
      "invisible",
      "dangerous"
    ],
    "answer": 1
  },
  {
    "section": "Vocabulary",
    "question": "Choose the correct word: She has a ___ for learning languages.",
    "options": [
      "talent",
      "flavor",
      "habit",
      "problem"
    ],
    "answer": 0
  },
  {
    "section": "Vocabulary",
    "question": "Break the ice means:",
    "options": [
      "Destroy ice",
      "Start a conversation",
      "Create problems",
      "Feel cold"
    ],
    "answer": 1
  },
  {
    "section": "Vocabulary",
    "question": "The word meticulous is closest in meaning to:",
    "options": [
      "careless",
      "thorough",
      "quick",
      "simple"
    ],
    "answer": 1
  },
  {
    "section": "Vocabulary",
    "question": "Which word means to make something less severe?",
    "options": [
      "exacerbate",
      "mitigate",
      "proliferate",
      "diminish"
    ],
    "answer": 1
  },
  {
    "section": "Vocabulary",
    "question": "A blessing in disguise refers to:",
    "options": [
      "A hidden curse",
      "Something bad that turns out good",
      "A religious event",
      "A disguise at a party"
    ],
    "answer": 1
  },
  {
    "section": "Vocabulary",
    "question": "The correct meaning of pragmatic is:",
    "options": [
      "idealistic",
      "practical",
      "theoretical",
      "artistic"
    ],
    "answer": 1
  },
  {
    "section": "Vocabulary",
    "question": "Choose the correct spelling:",
    "options": [
      "accomodate",
      "accommodate",
      "acomodate",
      "accomodatte"
    ],
    "answer": 1
  },
  {
    "section": "Reading",
    "question": "Read: Despite the rain, the outdoor concert went ahead as planned. What happened?",
    "options": [
      "The concert was cancelled",
      "The concert happened despite rain",
      "It did not rain",
      "The concert was moved indoors"
    ],
    "answer": 1
  },
  {
    "section": "Reading",
    "question": "She couldn't help laughing. This means:",
    "options": [
      "She tried not to laugh but failed",
      "She didn't want to laugh",
      "She helped someone laugh",
      "She was not funny"
    ],
    "answer": 0
  },
  {
    "section": "Reading",
    "question": "The more you practice, the better you become. This is:",
    "options": [
      "A question",
      "A conditional",
      "A comparative correlative",
      "A command"
    ],
    "answer": 2
  },
  {
    "section": "Reading",
    "question": "He ran out of money. This means:",
    "options": [
      "He went outside with money",
      "He had no money left",
      "He threw money away",
      "He found money outside"
    ],
    "answer": 1
  },
  {
    "section": "Grammar",
    "question": "I wish I ___ harder when I was in school.",
    "options": [
      "study",
      "studied",
      "had studied",
      "would study"
    ],
    "answer": 2
  },
  {
    "section": "Grammar",
    "question": "Not only ___ intelligent, but she is also creative.",
    "options": [
      "she is",
      "is she",
      "does she",
      "she does"
    ],
    "answer": 1
  },
  {
    "section": "Vocabulary",
    "question": "Which phrasal verb means to postpone?",
    "options": [
      "put off",
      "put on",
      "put up",
      "put out"
    ],
    "answer": 0
  }
];

var dailyChallengePool = [
  {
    "type": "vocab",
    "question": "What does eloquent mean?",
    "options": [
      "Quiet",
      "Articulate and persuasive",
      "Confused",
      "Angry"
    ],
    "answer": 1
  },
  {
    "type": "vocab",
    "question": "Choose the synonym of diligent:",
    "options": [
      "Lazy",
      "Hardworking",
      "Careless",
      "Quick"
    ],
    "answer": 1
  },
  {
    "type": "vocab",
    "question": "What does ephemeral mean?",
    "options": [
      "Lasting forever",
      "Short-lived",
      "Very tall",
      "Extremely large"
    ],
    "answer": 1
  },
  {
    "type": "vocab",
    "question": "The antonym of benevolent is:",
    "options": [
      "Kind",
      "Generous",
      "Malevolent",
      "Gentle"
    ],
    "answer": 2
  },
  {
    "type": "vocab",
    "question": "Scrutinize means:",
    "options": [
      "To ignore",
      "To examine closely",
      "To destroy",
      "To create"
    ],
    "answer": 1
  },
  {
    "type": "grammar",
    "question": "She ___ English since she was five.",
    "options": [
      "learns",
      "learned",
      "has been learning",
      "is learning"
    ],
    "answer": 2
  },
  {
    "type": "grammar",
    "question": "The cake ___ by my sister.",
    "options": [
      "baked",
      "was baked",
      "is baking",
      "bakes"
    ],
    "answer": 1
  },
  {
    "type": "grammar",
    "question": "He would have come if he ___ about the event.",
    "options": [
      "knows",
      "knew",
      "had known",
      "has known"
    ],
    "answer": 2
  },
  {
    "type": "grammar",
    "question": "Neither the teacher nor the students ___ aware of the change.",
    "options": [
      "was",
      "were",
      "is",
      "has been"
    ],
    "answer": 1
  },
  {
    "type": "grammar",
    "question": "I ___ rather you didn't do that.",
    "options": [
      "will",
      "would",
      "should",
      "could"
    ],
    "answer": 1
  },
  {
    "type": "grammar",
    "question": "She insisted that he ___ the truth.",
    "options": [
      "tells",
      "tell",
      "told",
      "telling"
    ],
    "answer": 1
  },
  {
    "type": "grammar",
    "question": "Hardly ___ arrived when the phone rang.",
    "options": [
      "I had",
      "had I",
      "I have",
      "have I"
    ],
    "answer": 1
  },
  {
    "type": "grammar",
    "question": "The book, along with the magazines, ___ on the table.",
    "options": [
      "are",
      "is",
      "were",
      "have been"
    ],
    "answer": 1
  },
  {
    "type": "grammar",
    "question": "He ran fast ___ he could catch the bus.",
    "options": [
      "so that",
      "although",
      "because",
      "unless"
    ],
    "answer": 0
  },
  {
    "type": "grammar",
    "question": "She is one of the students who ___ passed the exam.",
    "options": [
      "has",
      "have",
      "is",
      "was"
    ],
    "answer": 1
  },
  {
    "type": "vocab",
    "question": "What does capricious mean?",
    "options": [
      "Steady",
      "Unpredictable",
      "Beautiful",
      "Dangerous"
    ],
    "answer": 1
  },
  {
    "type": "vocab",
    "question": "Choose the correct meaning of gregarious:",
    "options": [
      "Shy",
      "Sociable",
      "Aggressive",
      "Quiet"
    ],
    "answer": 1
  },
  {
    "type": "vocab",
    "question": "Superfluous means:",
    "options": [
      "Necessary",
      "More than enough",
      "Below average",
      "Beautiful"
    ],
    "answer": 1
  },
  {
    "type": "vocab",
    "question": "The word tenacious is closest to:",
    "options": [
      "Weak",
      "Persistent",
      "Flexible",
      "Gentle"
    ],
    "answer": 1
  },
  {
    "type": "vocab",
    "question": "What does ostentatious mean?",
    "options": [
      "Humble",
      "Showy",
      "Hidden",
      "Simple"
    ],
    "answer": 1
  },
  {
    "type": "grammar",
    "question": "I wish I ___ a bird so I could fly.",
    "options": [
      "am",
      "was",
      "were",
      "be"
    ],
    "answer": 2
  },
  {
    "type": "grammar",
    "question": "They made him ___ the entire room.",
    "options": [
      "clean",
      "to clean",
      "cleaning",
      "cleaned"
    ],
    "answer": 0
  },
  {
    "type": "grammar",
    "question": "It is high time we ___ home.",
    "options": [
      "go",
      "went",
      "going",
      "gone"
    ],
    "answer": 1
  },
  {
    "type": "grammar",
    "question": "She speaks English ___ she were a native speaker.",
    "options": [
      "as",
      "like",
      "as if",
      "same"
    ],
    "answer": 2
  },
  {
    "type": "vocab",
    "question": "Perfidious means:",
    "options": [
      "Loyal",
      "Treacherous",
      "Honest",
      "Brave"
    ],
    "answer": 1
  },
  {
    "type": "vocab",
    "question": "What does mitigate mean?",
    "options": [
      "Increase",
      "Lessen",
      "Create",
      "Destroy"
    ],
    "answer": 1
  },
  {
    "type": "vocab",
    "question": "Choose the synonym of profound:",
    "options": [
      "Shallow",
      "Deep",
      "Light",
      "Simple"
    ],
    "answer": 1
  },
  {
    "type": "grammar",
    "question": "He is used to ___ early.",
    "options": [
      "wake",
      "waking",
      "woke",
      "woken"
    ],
    "answer": 1
  },
  {
    "type": "grammar",
    "question": "By the time we arrived, the movie ___.",
    "options": [
      "starts",
      "started",
      "had started",
      "has started"
    ],
    "answer": 2
  },
  {
    "type": "grammar",
    "question": "She asked me ___ I liked chocolate.",
    "options": [
      "that",
      "what",
      "if",
      "do"
    ],
    "answer": 2
  },
  {
    "type": "vocab",
    "question": "What does alleviate mean?",
    "options": [
      "Worsen",
      "Relieve",
      "Create",
      "Ignore"
    ],
    "answer": 1
  },
  {
    "type": "vocab",
    "question": "Ambiguous means:",
    "options": [
      "Clear",
      "Unclear",
      "Simple",
      "Difficult"
    ],
    "answer": 1
  },
  {
    "type": "grammar",
    "question": "You ___ see a doctor. You look very pale.",
    "options": [
      "should",
      "would",
      "could",
      "might"
    ],
    "answer": 0
  },
  {
    "type": "grammar",
    "question": "If she ___ more carefully, she wouldn't have made so many mistakes.",
    "options": [
      "works",
      "worked",
      "had worked",
      "has worked"
    ],
    "answer": 2
  },
  {
    "type": "vocab",
    "question": "Juxtapose means:",
    "options": [
      "Separate",
      "Place side by side",
      "Remove",
      "Combine"
    ],
    "answer": 1
  },
  {
    "type": "vocab",
    "question": "What is the meaning of recalcitrant?",
    "options": [
      "Obedient",
      "Stubbornly resistant",
      "Gentle",
      "Calm"
    ],
    "answer": 1
  },
  {
    "type": "grammar",
    "question": "___ he worked hard, he failed the exam.",
    "options": [
      "Despite",
      "Although",
      "Because",
      "So"
    ],
    "answer": 1
  },
  {
    "type": "grammar",
    "question": "We are looking forward ___ from you.",
    "options": [
      "hear",
      "to hear",
      "to hearing",
      "hearing"
    ],
    "answer": 2
  },
  {
    "type": "vocab",
    "question": "Impeccable means:",
    "options": [
      "Flawed",
      "Perfect",
      "Average",
      "Terrible"
    ],
    "answer": 1
  },
  {
    "type": "grammar",
    "question": "He denied ___ the window.",
    "options": [
      "break",
      "to break",
      "breaking",
      "broke"
    ],
    "answer": 2
  },
  {
    "type": "vocab",
    "question": "What does magnanimous mean?",
    "options": [
      "Petty",
      "Generous and forgiving",
      "Angry",
      "Sad"
    ],
    "answer": 1
  }
];

var irregularVerbs = [
  {
    "base": "arise",
    "past": "arose",
    "pastParticiple": "arisen",
    "meaning": "出现；产生"
  },
  {
    "base": "awake",
    "past": "awoke",
    "pastParticiple": "awoken",
    "meaning": "醒来"
  },
  {
    "base": "be",
    "past": "was/were",
    "pastParticiple": "been",
    "meaning": "是"
  },
  {
    "base": "bear",
    "past": "bore",
    "pastParticiple": "born/borne",
    "meaning": "忍受；生育"
  },
  {
    "base": "beat",
    "past": "beat",
    "pastParticiple": "beaten",
    "meaning": "打败"
  },
  {
    "base": "become",
    "past": "became",
    "pastParticiple": "become",
    "meaning": "变成"
  },
  {
    "base": "begin",
    "past": "began",
    "pastParticiple": "begun",
    "meaning": "开始"
  },
  {
    "base": "bend",
    "past": "bent",
    "pastParticiple": "bent",
    "meaning": "弯曲"
  },
  {
    "base": "bet",
    "past": "bet",
    "pastParticiple": "bet",
    "meaning": "打赌"
  },
  {
    "base": "bind",
    "past": "bound",
    "pastParticiple": "bound",
    "meaning": "绑；约束"
  },
  {
    "base": "bite",
    "past": "bit",
    "pastParticiple": "bitten",
    "meaning": "咬"
  },
  {
    "base": "bleed",
    "past": "bled",
    "pastParticiple": "bled",
    "meaning": "流血"
  },
  {
    "base": "blow",
    "past": "blew",
    "pastParticiple": "blown",
    "meaning": "吹"
  },
  {
    "base": "break",
    "past": "broke",
    "pastParticiple": "broken",
    "meaning": "打破"
  },
  {
    "base": "bring",
    "past": "brought",
    "pastParticiple": "brought",
    "meaning": "带来"
  },
  {
    "base": "build",
    "past": "built",
    "pastParticiple": "built",
    "meaning": "建造"
  },
  {
    "base": "burn",
    "past": "burnt",
    "pastParticiple": "burnt",
    "meaning": "燃烧"
  },
  {
    "base": "buy",
    "past": "bought",
    "pastParticiple": "bought",
    "meaning": "买"
  },
  {
    "base": "catch",
    "past": "caught",
    "pastParticiple": "caught",
    "meaning": "抓住"
  },
  {
    "base": "choose",
    "past": "chose",
    "pastParticiple": "chosen",
    "meaning": "选择"
  },
  {
    "base": "come",
    "past": "came",
    "pastParticiple": "come",
    "meaning": "来"
  },
  {
    "base": "cost",
    "past": "cost",
    "pastParticiple": "cost",
    "meaning": "花费"
  },
  {
    "base": "creep",
    "past": "crept",
    "pastParticiple": "crept",
    "meaning": "爬行"
  },
  {
    "base": "cut",
    "past": "cut",
    "pastParticiple": "cut",
    "meaning": "切"
  },
  {
    "base": "deal",
    "past": "dealt",
    "pastParticiple": "dealt",
    "meaning": "处理"
  },
  {
    "base": "dig",
    "past": "dug",
    "pastParticiple": "dug",
    "meaning": "挖"
  },
  {
    "base": "do",
    "past": "did",
    "pastParticiple": "done",
    "meaning": "做"
  },
  {
    "base": "draw",
    "past": "drew",
    "pastParticiple": "drawn",
    "meaning": "画；拉"
  },
  {
    "base": "dream",
    "past": "dreamt",
    "pastParticiple": "dreamt",
    "meaning": "做梦"
  },
  {
    "base": "drink",
    "past": "drank",
    "pastParticiple": "drunk",
    "meaning": "喝"
  },
  {
    "base": "drive",
    "past": "drove",
    "pastParticiple": "driven",
    "meaning": "驾驶"
  },
  {
    "base": "eat",
    "past": "ate",
    "pastParticiple": "eaten",
    "meaning": "吃"
  },
  {
    "base": "fall",
    "past": "fell",
    "pastParticiple": "fallen",
    "meaning": "落下"
  },
  {
    "base": "feed",
    "past": "fed",
    "pastParticiple": "fed",
    "meaning": "喂"
  },
  {
    "base": "feel",
    "past": "felt",
    "pastParticiple": "felt",
    "meaning": "感觉"
  },
  {
    "base": "fight",
    "past": "fought",
    "pastParticiple": "fought",
    "meaning": "战斗"
  },
  {
    "base": "find",
    "past": "found",
    "pastParticiple": "found",
    "meaning": "找到"
  },
  {
    "base": "fly",
    "past": "flew",
    "pastParticiple": "flown",
    "meaning": "飞"
  },
  {
    "base": "forget",
    "past": "forgot",
    "pastParticiple": "forgotten",
    "meaning": "忘记"
  },
  {
    "base": "forgive",
    "past": "forgave",
    "pastParticiple": "forgiven",
    "meaning": "原谅"
  },
  {
    "base": "freeze",
    "past": "froze",
    "pastParticiple": "frozen",
    "meaning": "冻结"
  },
  {
    "base": "get",
    "past": "got",
    "pastParticiple": "got/gotten",
    "meaning": "得到"
  },
  {
    "base": "give",
    "past": "gave",
    "pastParticiple": "given",
    "meaning": "给"
  },
  {
    "base": "go",
    "past": "went",
    "pastParticiple": "gone",
    "meaning": "去"
  },
  {
    "base": "grow",
    "past": "grew",
    "pastParticiple": "grown",
    "meaning": "生长"
  },
  {
    "base": "hang",
    "past": "hung",
    "pastParticiple": "hung",
    "meaning": "挂"
  },
  {
    "base": "have",
    "past": "had",
    "pastParticiple": "had",
    "meaning": "有"
  },
  {
    "base": "hear",
    "past": "heard",
    "pastParticiple": "heard",
    "meaning": "听到"
  },
  {
    "base": "hide",
    "past": "hid",
    "pastParticiple": "hidden",
    "meaning": "隐藏"
  },
  {
    "base": "hit",
    "past": "hit",
    "pastParticiple": "hit",
    "meaning": "击打"
  },
  {
    "base": "hold",
    "past": "held",
    "pastParticiple": "held",
    "meaning": "握住"
  },
  {
    "base": "hurt",
    "past": "hurt",
    "pastParticiple": "hurt",
    "meaning": "伤害"
  },
  {
    "base": "keep",
    "past": "kept",
    "pastParticiple": "kept",
    "meaning": "保持"
  },
  {
    "base": "know",
    "past": "knew",
    "pastParticiple": "known",
    "meaning": "知道"
  },
  {
    "base": "lay",
    "past": "laid",
    "pastParticiple": "laid",
    "meaning": "放置"
  },
  {
    "base": "lead",
    "past": "led",
    "pastParticiple": "led",
    "meaning": "领导"
  },
  {
    "base": "leave",
    "past": "left",
    "pastParticiple": "left",
    "meaning": "离开"
  }
];

var grammarRefData = [
  {
    title: '\u540d\u8bcd (Nouns)',
    content: '## \u540d\u8bcd (Nouns)\n\n\u540d\u8bcd\u662f\u8868\u793a\u4eba\u3001\u4e8b\u7269\u3001\u5730\u70b9\u6216\u62bd\u8c61\u6982\u5ff5\u7684\u8bcd\u3002\n\n### \u53ef\u6570\u540d\u8bcd\u4e0e\u4e0d\u53ef\u6570\u540d\u8bcd\n\n\u53ef\u6570\u540d\u8bcd\u6709\u5355\u6570\u548c\u590d\u6570\u5f62\u5f0f\uff1a\n- \u89c4\u5219\u53d8\u5316\uff1abook \u2192 books, cat \u2192 cats, box \u2192 boxes\n- \u4e0d\u89c4\u5219\u53d8\u5316\uff1aman \u2192 men, child \u2192 children, mouse \u2192 mice\n\n\u4e0d\u53ef\u6570\u540d\u8bcd\u6ca1\u6709\u590d\u6570\u5f62\u5f0f\uff1a\n- water, milk, bread, information, advice, news, furniture\n\n### \u540d\u8bcd\u7684\u6240\u6709\u683c\n\n- \u5355\u6570\uff1athe student\'s book\n- \u590d\u6570\uff1athe students\' books\n\n### \u96c6\u5408\u540d\u8bcd\n\nfamily, team, audience, class \u7b49\u53ef\u4ee5\u770b\u4f5c\u5355\u6570\u6216\u590d\u6570\u3002'
  },
  {
    title: '\u4ee3\u8bcd (Pronouns)',
    content: '## \u4ee3\u8bcd (Pronouns)\n\n\u4ee3\u8bcd\u7528\u4e8e\u4ee3\u66ff\u540d\u8bcd\uff0c\u907f\u514d\u91cd\u590d\u3002\n\n### \u4eba\u79f0\u4ee3\u8bcd\n\n| \u4e3b\u683c | \u5bbe\u683c | \u6240\u6709\u683c | \u53cd\u8eab\u4ee3\u8bcd |\n|------|------|--------|----------|\n| I | me | my/mine | myself |\n| you | you | your/yours | yourself |\n| he | him | his | himself |\n| she | her | her/hers | herself |\n| it | it | its | itself |\n| we | us | our/ours | ourselves |\n| they | them | their/theirs | themselves |\n\n### \u6307\u793a\u4ee3\u8bcd\n\n- this/that (\u5355\u6570)\n- these/those (\u590d\u6570)\n\n### \u4e0d\u5b9a\u4ee3\u8bcd\n\n- some, any, no, every + one/body/thing/where\n- many, much, few, little, several, enough\n\n### \u5173\u7cfb\u4ee3\u8bcd\n\n- who (\u4eba), which (\u7269), that (\u4eba/\u7269), whose (\u6240\u5c5e)'
  },
  {
    title: '\u5f62\u5bb9\u8bcd\u4e0e\u526f\u8bcd',
    content: '## \u5f62\u5bb9\u8bcd\u4e0e\u526f\u8bcd\n\n### \u5f62\u5bb9\u8bcd\n\n\u5f62\u5bb9\u8bcd\u4fee\u9970\u540d\u8bcd\uff0c\u8bf4\u660e\u5176\u6027\u8d28\u6216\u7279\u5f81\u3002\n\n\u6bd4\u8f83\u7ea7\u548c\u6700\u9ad8\u7ea7\uff1a\n\n| \u539f\u7ea7 | \u6bd4\u8f83\u7ea7 | \u6700\u9ad8\u7ea7 |\n|------|--------|--------|\n| tall | taller | tallest |\n| beautiful | more beautiful | most beautiful |\n| good | better | best |\n| bad | worse | worst |\n\n### \u526f\u8bcd\n\n\u526f\u8bcd\u4fee\u9970\u52a8\u8bcd\u3001\u5f62\u5bb9\u8bcd\u6216\u5176\u4ed6\u526f\u8bcd\u3002\n\n\u79cd\u7c7b\uff1a\n- \u65b9\u5f0f\u526f\u8bcd\uff1aquickly, slowly, carefully\n- \u65f6\u95f4\u526f\u8bcd\uff1anow, yesterday, already\n- \u9891\u7387\u526f\u8bcd\uff1aalways, often, sometimes\n- \u7a0b\u5ea6\u526f\u8bcd\uff1avery, quite, extremely\n\n\u4f4d\u7f6e\u89c4\u5219\uff1a\n- \u65b9\u5f0f\u526f\u8bcd\u901a\u5e38\u653e\u5728\u52a8\u8bcd\u540e\u9762\n- \u9891\u7387\u526f\u8bcd\u653e\u5728be\u52a8\u8bcd\u540e\u9762\uff0c\u5b9e\u4e49\u52a8\u8bcd\u524d\u9762\n- \u7a0b\u5ea6\u526f\u8bcd\u653e\u5728\u6240\u4fee\u9970\u7684\u8bcd\u524d\u9762'
  },
  {
    title: '\u52a8\u8bcd\u4e0e\u65f6\u6001',
    content: '## \u52a8\u8bcd\u4e0e\u65f6\u6001\n\n### 12\u79cd\u57fa\u672c\u65f6\u6001\n\n| \u65f6\u6001 | \u7ed3\u6784 |\n|------|------|\n| \u4e00\u822c\u73b0\u5728 | V/V-s |\n| \u73b0\u5728\u8fdb\u884c | am/is/are + V-ing |\n| \u73b0\u5728\u5b8c\u6210 | have/has + p.p. |\n| \u73b0\u5728\u5b8c\u6210\u8fdb\u884c | have/has been + V-ing |\n| \u4e00\u822c\u8fc7\u53bb | V-ed |\n| \u8fc7\u53bb\u8fdb\u884c | was/were + V-ing |\n| \u8fc7\u53bb\u5b8c\u6210 | had + p.p. |\n| \u8fc7\u53bb\u5b8c\u6210\u8fdb\u884c | had been + V-ing |\n| \u4e00\u822c\u5c06\u6765 | will + V |\n| \u5c06\u6765\u8fdb\u884c | will be + V-ing |\n| \u5c06\u6765\u5b8c\u6210 | will have + p.p. |\n| \u5c06\u6765\u5b8c\u6210\u8fdb\u884c | will have been + V-ing |\n\n### \u52a8\u8bcd\u7684\u5206\u7c7b\n\n- \u5b9e\u4e49\u52a8\u8bcd\uff1arun, eat, study\n- \u7cfb\u52a8\u8bcd\uff1abe, seem, become, feel, look\n- \u52a9\u52a8\u8bcd\uff1ado, have, will, shall\n- \u60c5\u6001\u52a8\u8bcd\uff1acan, may, must, should, could, might'
  },
  {
    title: '\u51a0\u8bcd (Articles)',
    content: '## \u51a0\u8bcd (Articles)\n\n### \u4e0d\u5b9a\u51a0\u8bcd a/an\n\n\u7528\u4e8e\u7b2c\u4e00\u6b21\u63d0\u5230\u7684\u5355\u6570\u53ef\u6570\u540d\u8bcd\u524d\uff1a\n- a + \u8f85\u97f3\u97f3\u7d20\uff1aa book, a university\n- an + \u5143\u97f3\u97f3\u7d20\uff1aan apple, an hour\n\n### \u5b9a\u51a0\u8bcd the\n\n\u7528\u4e8e\u7279\u6307\u7684\u4eba\u6216\u7269\uff1a\n- \u524d\u9762\u63d0\u5230\u8fc7\u7684\n- \u72ec\u4e00\u65e0\u4e8c\u7684\uff1athe sun, the moon\n- \u6700\u9ad8\u7ea7\u524d\uff1athe best student\n- \u5e8f\u6570\u8bcd\u524d\uff1athe first day\n- \u65b9\u4f4d\u540d\u8bcd\u524d\uff1ain the east\n\n### \u96f6\u51a0\u8bcd\n\n\u4ee5\u4e0b\u60c5\u51b5\u4e0d\u52a0\u51a0\u8bcd\uff1a\n- \u6cdb\u6307\u590d\u6570\u540d\u8bcd\uff1aDogs are loyal animals.\n- \u6cdb\u6307\u4e0d\u53ef\u6570\u540d\u8bcd\uff1aWater is important.\n- \u4e13\u6709\u540d\u8bcd\uff1aChina, Beijing\n- \u4e09\u9910\uff1abreakfast, lunch, dinner\n- \u7403\u7c7b\u8fd0\u52a8\uff1aplay basketball'
  },
  {
    title: '\u4ecb\u8bcd (Prepositions)',
    content: '## \u4ecb\u8bcd (Prepositions)\n\n### \u65f6\u95f4\u4ecb\u8bcd\n\n- at: \u5177\u4f53\u65f6\u95f4\u70b9 \u2192 at 8 o\'clock, at noon\n- on: \u5177\u4f53\u65e5\u671f/\u661f\u671f \u2192 on Monday, on March 5th\n- in: \u8f83\u957f\u65f6\u95f4\u6bb5 \u2192 in 2024, in January, in the morning\n\n### \u5730\u70b9\u4ecb\u8bcd\n\n- at: \u5177\u4f53\u5730\u70b9 \u2192 at the station, at school\n- in: \u5185\u90e8\u7a7a\u95f4 \u2192 in the room, in Beijing\n- on: \u8868\u9762\u4e0a \u2192 on the table, on the wall\n\n### \u5176\u4ed6\u5e38\u7528\u4ecb\u8bcd\n\n- by, with, for\n- from, to, of\n- about, after, before\n- between, among\n- through, across, along\n\n### \u4ecb\u8bcd\u56fa\u5b9a\u642d\u914d\n\n- interested in, good at, afraid of\n- depend on, belong to, wait for\n- look for, look after, look forward to'
  },
  {
    title: '\u6761\u4ef6\u53e5 (Conditionals)',
    content: '## \u6761\u4ef6\u53e5 (Conditionals)\n\n### \u96f6\u6761\u4ef6\u53e5 (\u666e\u904d\u771f\u7406)\n\nIf + \u4e00\u822c\u73b0\u5728\u65f6, \u4e3b\u53e5\u7528\u4e00\u822c\u73b0\u5728\u65f6\uff1a\n- If you heat water, it boils.\n\n### \u7b2c\u4e00\u6761\u4ef6\u53e5 (\u771f\u5b9e\u53ef\u80fd)\n\nIf + \u4e00\u822c\u73b0\u5728\u65f6, \u4e3b\u53e5\u7528\u4e00\u822c\u5c06\u6765\u65f6\uff1a\n- If it rains tomorrow, I will stay home.\n\n### \u7b2c\u4e8c\u6761\u4ef6\u53e5 (\u865a\u62df\u73b0\u5728)\n\nIf + \u4e00\u822c\u8fc7\u53bb\u65f6, \u4e3b\u53e5\u7528 would + \u52a8\u8bcd\u539f\u5f62\uff1a\n- If I were rich, I would travel the world.\n\n### \u7b2c\u4e09\u6761\u4ef6\u53e5 (\u865a\u62df\u8fc7\u53bb)\n\nIf + \u8fc7\u53bb\u5b8c\u6210\u65f6, \u4e3b\u53e5\u7528 would have + \u8fc7\u53bb\u5206\u8bcd\uff1a\n- If I had studied harder, I would have passed the exam.\n\n### \u6df7\u5408\u6761\u4ef6\u53e5\n\n- If I had studied medicine, I would be a doctor now.\n- If she were more careful, she would not have made that mistake.'
  },
  {
    title: '\u88ab\u52a8\u8bed\u6001 (Passive Voice)',
    content: '## \u88ab\u52a8\u8bed\u6001 (Passive Voice)\n\n### \u6784\u6210\n\nbe + \u8fc7\u53bb\u5206\u8bcd (p.p.)\n\n### \u5404\u79cd\u65f6\u6001\u7684\u88ab\u52a8\u8bed\u6001\n\n| \u65f6\u6001 | \u88ab\u52a8\u5f62\u5f0f |\n|------|----------|\n| \u4e00\u822c\u73b0\u5728 | am/is/are + p.p. |\n| \u4e00\u822c\u8fc7\u53bb | was/were + p.p. |\n| \u4e00\u822c\u5c06\u6765 | will be + p.p. |\n| \u73b0\u5728\u8fdb\u884c | am/is/are being + p.p. |\n| \u8fc7\u53bb\u8fdb\u884c | was/were being + p.p. |\n| \u73b0\u5728\u5b8c\u6210 | have/has been + p.p. |\n| \u8fc7\u53bb\u5b8c\u6210 | had been + p.p. |\n\n### \u4f7f\u7528\u573a\u5408\n\n1. \u4e0d\u77e5\u9053\u6216\u6ca1\u5fc5\u8981\u8bf4\u660e\u52a8\u4f5c\u7684\u6267\u884c\u8005\n2. \u5f3a\u8c03\u52a8\u4f5c\u7684\u627f\u53d7\u8005\n3. \u66f4\u6b63\u5f0f\u7684\u8bed\u6c14\n\n### \u5e26\u60c5\u6001\u52a8\u8bcd\u7684\u88ab\u52a8\n\n- can be done, must be done, should be done'
  },
  {
    title: '\u5b9a\u8bed\u4ece\u53e5 (Relative Clauses)',
    content: '## \u5b9a\u8bed\u4ece\u53e5 (Relative Clauses)\n\n### \u5173\u7cfb\u4ee3\u8bcd\n\n- who: \u5148\u884c\u8bcd\u4e3a\u4eba\uff08\u4e3b\u683c\uff09\n- whom: \u5148\u884c\u8bcd\u4e3a\u4eba\uff08\u5bbe\u683c\uff09\n- whose: \u8868\u793a\u6240\u5c5e\u5173\u7cfb\n- which: \u5148\u884c\u8bcd\u4e3a\u7269\n- that: \u5148\u884c\u8bcd\u4e3a\u4eba\u6216\u7269\n\n### \u5173\u7cfb\u526f\u8bcd\n\n- when: \u5148\u884c\u8bcd\u4e3a\u65f6\u95f4\n- where: \u5148\u884c\u8bcd\u4e3a\u5730\u70b9\n- why: \u5148\u884c\u8bcd\u4e3a reason\n\n### \u9650\u5236\u6027 vs \u975e\u9650\u5236\u6027\n\n\u9650\u5236\u6027\u5b9a\u8bed\u4ece\u53e5\uff08\u65e0\u9017\u53f7\uff09\uff1a\n- The man who lives next door is a doctor.\n\n\u975e\u9650\u5236\u6027\u5b9a\u8bed\u4ece\u53e5\uff08\u6709\u9017\u53f7\uff09\uff1a\n- My father, who is 60, is a teacher.\n\n### \u53ea\u7528 that \u7684\u60c5\u51b5\n\n1. \u5148\u884c\u8bcd\u662f all, everything, nothing, anything\n2. \u5148\u884c\u8bcd\u88ab\u6700\u9ad8\u7ea7\u4fee\u9970\n3. \u5148\u884c\u8bcd\u88ab\u5e8f\u6570\u8bcd\u4fee\u9970\n4. \u5148\u884c\u8bcd\u540c\u65f6\u5305\u542b\u4eba\u548c\u7269'
  },
  {
    title: '\u865a\u62df\u8bed\u6c14 (Subjunctive Mood)',
    content: '## \u865a\u62df\u8bed\u6c14 (Subjunctive Mood)\n\n### wish \u53e5\u578b\n\n- I wish I were taller. (\u5bf9\u73b0\u5728\u7684\u865a\u62df)\n- I wish I had studied harder. (\u5bf9\u8fc7\u53bb\u7684\u865a\u62df)\n- I wish I could fly. (\u5bf9\u5c06\u6765\u7684\u865a\u62df)\n\n### if only \u53e5\u578b\n\n\u4e0e wish \u7c7b\u4f3c\uff0c\u4f46\u8bed\u6c14\u66f4\u5f3a\u70c8\uff1a\n- If only I knew the answer!\n- If only I had arrived earlier!\n\n### suggest/demand/insist \u540e\u7684 that \u4ece\u53e5\n\n\u7528\u52a8\u8bcd\u539f\u5f62\uff1a\n- She suggested that he go home early.\n- The teacher demanded that every student be on time.\n\n### would rather\n\n- I would rather you came tomorrow.\n- I would rather you had come yesterday.\n\n### as if / as though\n\n- He talks as if he knew everything.\n- She looks as if she had seen a ghost.\n\n### It\'s time\n\n- It\'s time we went home.\n- It\'s high time you started working.'
  }
];


var authModule = {
  _loginAttempts: {},
  getUsers: function() {
    try {
      return JSON.parse(localStorage.getItem('englishLearnUsers')) || {};
    } catch (e) {
      console.error('Failed to load users:', e);
      return {};
    }
  },
  saveUsers: function(users) {
    try {
      localStorage.setItem('englishLearnUsers', JSON.stringify(users));
    } catch (e) {
      console.error('Failed to save users:', e);
      showToast('用户数据保存失败，浏览器存储可能已满', 'danger');
    }
  },
  _oldHashPassword: function(pwd) {
    var hash = 0;
    for (var i = 0; i < pwd.length; i++) {
      var chr = pwd.charCodeAt(i);
      hash = ((hash << 5) - hash) + chr;
      hash |= 0;
    }
    return 'h' + Math.abs(hash).toString(36);
  },
  hashPassword: function(pwd, salt) {
    var raw = pwd + ':' + salt;
    var h = 0x811c9dc5;
    for (var i = 0; i < raw.length; i++) {
      h ^= raw.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return 'v2$' + salt + '$' + ('00000000' + (h >>> 0).toString(16)).slice(-8);
  },
  _generateSalt: function() {
    var arr = new Uint8Array(8);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(arr);
    } else {
      for (var i = 0; i < 8; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(arr).map(function(b) { return b.toString(16).padStart(2, '0'); }).join('');
  },
  getCurrentUser: function() {
    return localStorage.getItem('englishLearnCurrentUser') || null;
  },
  isGuestMode: function() {
    return localStorage.getItem('englishLearnGuestMode') === '1';
  },
  enterGuestMode: function() {
    this.setCurrentUser(null);
    localStorage.setItem('englishLearnGuestMode', '1');
  },
  exitGuestMode: function() {
    localStorage.removeItem('englishLearnGuestMode');
  },
  setCurrentUser: function(username) {
    if (username) {
      localStorage.setItem('englishLearnCurrentUser', username);
    } else {
      localStorage.removeItem('englishLearnCurrentUser');
    }
  },
  _isLocked: function(username) {
    var info = this._loginAttempts[username];
    if (!info) return false;
    if (info.count >= 5 && Date.now() - info.lastAttempt < 30000) return true;
    if (info.count >= 5) { delete this._loginAttempts[username]; return false; }
    return false;
  },
  register: function(username, password) {
    if (!username || username.length < 3 || username.length > 20) {
      return { ok: false, msg: '用户名需要3-20个字符' };
    }
    if (!/^[a-zA-Z0-9_\u4e00-\u9fa5]+$/.test(username)) {
      return { ok: false, msg: '用户名只能包含字母、数字、下划线或中文' };
    }
    if (!password || password.length < 6) {
      return { ok: false, msg: '密码至少6个字符' };
    }
    var users = this.getUsers();
    if (users[username]) {
      return { ok: false, msg: '用户名已存在' };
    }
    var salt = this._generateSalt();
    users[username] = { password: this.hashPassword(password, salt), salt: salt, createdAt: Date.now() };
    this.saveUsers(users);
    return { ok: true };
  },
  login: function(username, password) {
    if (!username || !password) {
      return { ok: false, msg: '请输入用户名和密码' };
    }
    if (this._isLocked(username)) {
      return { ok: false, msg: '登录尝试过多，请30秒后再试' };
    }
    var users = this.getUsers();
    if (!users[username]) {
      return { ok: false, msg: '用户名不存在' };
    }
    var stored = users[username].password;
    var matched = false;
    if (stored.startsWith('v2$')) {
      var salt = stored.split('$')[1];
      matched = stored === this.hashPassword(password, salt);
    } else {
      matched = stored === this._oldHashPassword(password);
      if (matched) {
        var salt = this._generateSalt();
        users[username].password = this.hashPassword(password, salt);
        users[username].salt = salt;
        this.saveUsers(users);
      }
    }
    if (!matched) {
      if (!this._loginAttempts[username]) this._loginAttempts[username] = { count: 0, lastAttempt: 0 };
      this._loginAttempts[username].count++;
      this._loginAttempts[username].lastAttempt = Date.now();
      var remaining = 5 - this._loginAttempts[username].count;
      return { ok: false, msg: remaining > 0 ? '密码错误，还可尝试 ' + remaining + ' 次' : '登录尝试过多，请30秒后再试' };
    }
    delete this._loginAttempts[username];
    this.setCurrentUser(username);
    return { ok: true };
  },
  logout: function() {
    this.setCurrentUser(null);
    this.exitGuestMode();
  },
  isLoggedIn: function() {
    return this.getCurrentUser() !== null || this.isGuestMode();
  },
  changePassword: function(oldPwd, newPwd) {
    var user = this.getCurrentUser();
    if (!user) return { ok: false, msg: '未登录' };
    var users = this.getUsers();
    if (!users[user]) return { ok: false, msg: '用户不存在' };
    var stored = users[user].password;
    var matched = false;
    if (stored.startsWith('v2$')) {
      var salt = stored.split('$')[1];
      matched = stored === this.hashPassword(oldPwd, salt);
    } else {
      matched = stored === this._oldHashPassword(oldPwd);
    }
    if (!matched) return { ok: false, msg: '原密码错误' };
    if (newPwd.length < 6) return { ok: false, msg: '新密码至少6个字符' };
    var newSalt = this._generateSalt();
    users[user].password = this.hashPassword(newPwd, newSalt);
    users[user].salt = newSalt;
    this.saveUsers(users);
    return { ok: true, msg: '密码修改成功' };
  }
};

var achievements = [
  { id: 'first_word', name: 'First Word', icon: '\U0001f4d7', description: 'Learn your first word', condition: function(s) { return s.learnedWords.length >= 1; } },
  { id: 'ten_words', name: 'Word Collector', icon: '\U0001f4d8', description: 'Learn 10 words', condition: function(s) { return s.learnedWords.length >= 10; } },
  { id: 'fifty_words', name: 'Vocabulary Builder', icon: '\U0001f4d9', description: 'Learn 50 words', condition: function(s) { return s.learnedWords.length >= 50; } },
  { id: 'hundred_words', name: 'Word Master', icon: '\U0001f4d5', description: 'Learn 100 words', condition: function(s) { return s.learnedWords.length >= 100; } },
  { id: 'first_grammar', name: 'Grammar Novice', icon: '\u270f\ufe0f', description: 'Complete your first grammar exercise', condition: function(s) { return s.questionRecords.filter(function(r) { return r.type === 'grammar'; }).length >= 1; } },
  { id: 'grammar_pro', name: 'Grammar Expert', icon: '\U0001f4dd', description: 'Complete 50 grammar exercises', condition: function(s) { return s.questionRecords.filter(function(r) { return r.type === 'grammar'; }).length >= 50; } },
  { id: 'perfect_score', name: 'Perfectionist', icon: '\U0001f4af', description: 'Get a perfect score on any exercise', condition: function(s) { return s.questionRecords.some(function(r) { return r.perfect; }); } },
  { id: 'streak_3', name: 'Consistent Learner', icon: '\U0001f525', description: 'Maintain a 3-day streak', condition: function(s) { return s.streak >= 3; } },
  { id: 'streak_7', name: 'Weekly Warrior', icon: '\u26a1', description: 'Maintain a 7-day streak', condition: function(s) { return s.streak >= 7; } },
  { id: 'streak_30', name: 'Monthly Champion', icon: '\U0001f3c6', description: 'Maintain a 30-day streak', condition: function(s) { return s.streak >= 30; } },
  { id: 'first_reading', name: 'Bookworm', icon: '\U0001f4d6', description: 'Complete your first reading exercise', condition: function(s) { return s.questionRecords.filter(function(r) { return r.type === 'reading'; }).length >= 1; } },
  { id: 'first_listening', name: 'Good Listener', icon: '\U0001f3a7', description: 'Complete your first listening exercise', condition: function(s) { return s.questionRecords.filter(function(r) { return r.type === 'listening'; }).length >= 1; } },
  { id: 'first_writing', name: 'Young Writer', icon: '\u270d\ufe0f', description: 'Complete your first writing exercise', condition: function(s) { return s.questionRecords.filter(function(r) { return r.type === 'writing'; }).length >= 1; } },
  { id: 'xp_500', name: 'Rising Star', icon: '\u2b50', description: 'Earn 500 XP', condition: function(s) { return s.xp >= 500; } },
  { id: 'xp_2000', name: 'English Scholar', icon: '\U0001f31f', description: 'Earn 2000 XP', condition: function(s) { return s.xp >= 2000; } },
  { id: 'xp_5000', name: 'Language Legend', icon: '\U0001f4ab', description: 'Earn 5000 XP', condition: function(s) { return s.xp >= 5000; } },
  { id: 'challenge_done', name: 'Challenger', icon: '\U0001f3af', description: 'Complete a daily challenge', condition: function(s) { return s.challengeBest >= 0; } },
  { id: 'level_test_done', name: 'Test Taker', icon: '\U0001f4cb', description: 'Complete a level test', condition: function(s) { return s.testLevel !== null; } },
  { id: 'game_master', name: 'Game Master', icon: '\U0001f3ae', description: 'Play all three word games', condition: function(s) { return s.gamesPlayed && s.gamesPlayed.match && s.gamesPlayed.scramble && s.gamesPlayed.speed; } }
];

var DEFAULT_STATE = {
  _version: 2,
  xp: 0,
  level: 1,
  streak: 0,
  lastStudyDate: null,
  studyDays: [],
  learnedWords: [],
  questionRecords: [],
  dailyXpEarned: 0,
  dailyGoal: 20,
  dailyDate: null,
  darkMode: false,
  animationEnabled: true,
  speechRate: 1,
  speechAccent: 'en-US',
  challengeBest: -1,
  challengeLastDate: null,
  testLevel: null,
  testScores: null,
  glmApiKey: '',
  gamesPlayed: { match: false, scramble: false, speed: false },
  achievementUnlocked: [],
  vocabStats: { beginner: 0, intermediate: 0, advanced: 0 },
  grammarStats: {},
  categoryStats: { vocabulary: 0, grammar: 0, reading: 0, listening: 0, writing: 0, games: 0 },
  nickname: null,
  avatarEmoji: null,
  avatarUrl: null,
  reminderEnabled: false,
  reminderTime: '09:00',
  anonymousLeaderboard: false,
  profilePublic: true
};

function getStateKey() {
  var user = authModule.getCurrentUser();
  return user ? 'englishLearnState_' + user : 'englishLearnState';
}

function loadState() {
  try {
    var key = getStateKey();
    var saved = localStorage.getItem(key);
    if (saved) {
      var parsed = JSON.parse(saved);
      var result = {};
      Object.keys(DEFAULT_STATE).forEach(function(k) {
        result[k] = parsed.hasOwnProperty(k) ? parsed[k] : DEFAULT_STATE[k];
      });
      return result;
    }
  } catch (e) {
    console.error('Failed to load state:', e);
  }
  var fresh = {};
  Object.keys(DEFAULT_STATE).forEach(function(k) {
    fresh[k] = DEFAULT_STATE[k];
  });
  return fresh;
}

function saveState() {
  try {
    if (state.questionRecords && state.questionRecords.length > 2000) {
      state.questionRecords = state.questionRecords.slice(-2000);
      showToast('旧练习记录已自动归档', 'info');
    }
    localStorage.setItem(getStateKey(), JSON.stringify(state));
    if (typeof apiAdapter !== 'undefined' && apiAdapter.isOnline() && !authModule.isGuestMode()) {
      apiAdapter.saveState(state);
    }
  } catch (e) {
    console.error('Failed to save state:', e);
    showToast('数据保存失败，浏览器存储可能已满', 'danger');
  }
}

function addXP(amount) {
  state.xp += amount;
  state.dailyXpEarned = (state.dailyXpEarned || 0) + amount;
  var newLevel = Math.floor(state.xp / 100) + 1;
  if (newLevel > state.level) {
    state.level = newLevel;
    showToast('Level Up! You are now Level ' + state.level + '!', 'success');
  }
  saveState();
  updateHomeStats();
}

function recordStudyDay() {
  var today = beijingDateOfTs(Date.now()); // 北京日界（UTC+8），与周报/统计口径一致
  if (state.lastStudyDate !== today) {
    var yesterdayStr = beijingDateOfTs(Date.now() - 86400000); // 昨日（北京）
    if (state.lastStudyDate === yesterdayStr) {
      state.streak += 1;
    } else if (state.lastStudyDate !== today) {
      state.streak = 1;
    }
    state.lastStudyDate = today;
    if (state.studyDays.indexOf(today) === -1) {
      state.studyDays.push(today);
    }
    state.dailyDate = today;
    state.dailyXpEarned = 0;
    saveState();
  }
}

function getUserLevel() {
  if (state.testLevel) return state.testLevel;
  var avg = 0;
  var count = 0;
  state.questionRecords.forEach(function(r) {
    if (r.correct !== undefined) {
      avg += r.correct ? 1 : 0;
      count++;
    }
  });
  if (count === 0) return 'Unknown';
  var rate = avg / count;
  if (rate >= 0.9) return 'C1';
  if (rate >= 0.75) return 'B2';
  if (rate >= 0.6) return 'B1';
  if (rate >= 0.4) return 'A2';
  return 'A1';
}

var state = null;

var toastQueue = [];
var isShowingToast = false;

function showToast(message, type) {
  type = type || 'info';
  toastQueue.push({ message: message, type: type });
  if (!isShowingToast) {
    processToastQueue();
  }
}

function processToastQueue() {
  if (toastQueue.length === 0) {
    isShowingToast = false;
    return;
  }
  isShowingToast = true;
  var toast = toastQueue.shift();
  var toastEl = document.getElementById('toast');
  if (!toastEl) { isShowingToast = false; return; }
  toastEl.textContent = toast.message;
  toastEl.className = 'toast toast-' + toast.type + ' show';
  setTimeout(function() {
    toastEl.className = 'toast';
    setTimeout(processToastQueue, 300);
  }, 2500);
}

var modalResolve = null;
var modalPreviousFocus = null;

function showModal(title, bodyHTML, showCancel) {
  var overlay = document.getElementById('modalOverlay');
  var titleEl = document.getElementById('modalTitle');
  var bodyEl = document.getElementById('modalBody');
  var cancelBtn = document.getElementById('modalCancel');
  if (!overlay) return Promise.resolve(false);
  modalPreviousFocus = document.activeElement;
  if (titleEl) titleEl.textContent = title;
  if (bodyEl) bodyEl.innerHTML = bodyHTML;
  if (cancelBtn) cancelBtn.style.display = showCancel ? '' : 'none';
  overlay.classList.add('show');
  var closeBtn = document.getElementById('modalClose');
  if (closeBtn) closeBtn.focus();
  overlay._trapHandler = function(e) {
    if (e.key !== 'Tab') return;
    var focusable = overlay.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (focusable.length === 0) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) { e.preventDefault(); last.focus(); }
    } else {
      if (document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  overlay.addEventListener('keydown', overlay._trapHandler);
  return new Promise(function(resolve) {
    modalResolve = resolve;
  });
}

function hideModal(result) {
  var overlay = document.getElementById('modalOverlay');
  if (overlay) {
    overlay.classList.remove('show');
    if (overlay._trapHandler) {
      overlay.removeEventListener('keydown', overlay._trapHandler);
      overlay._trapHandler = null;
    }
  }
  if (modalResolve) {
    modalResolve(result);
    modalResolve = null;
  }
  if (modalPreviousFocus) {
    try { modalPreviousFocus.focus(); } catch(e) { /* element removed from DOM */ }
    modalPreviousFocus = null;
  }
}

function escapeHtml(str) {
  var div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function formatMarkdown(text) {
  var html = escapeHtml(text);
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  html = html.replace(/^- (.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');
  html = html.replace(/\|(.+)\|/g, function(match) {
    var cells = match.split('|').filter(function(c) { return c.trim() !== ''; });
    var row = cells.map(function(c) { return '<td>' + c.trim() + '</td>'; }).join('');
    return '<tr>' + row + '</tr>';
  });
  html = html.replace(/(<tr>.*<\/tr>\n?)+/g, '<table border="1">$&</table>');
  html = html.replace(/\n\n/g, '</p><p>');
  html = html.replace(/\n/g, '<br>');
  html = '<p>' + html + '</p>';
  return html;
}

function speak(text, callback, rate) {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    var utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = state.speechAccent || 'en-US';
    utterance.rate = rate || state.speechRate || 1;
    if (callback) {
      utterance.onend = callback;
    }
    window.speechSynthesis.speak(utterance);
  }
}

function shuffleArray(arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var temp = a[i];
    a[i] = a[j];
    a[j] = temp;
  }
  return a;
}

function levenshtein(a, b) {
  var m = a.length;
  var n = b.length;
  var dp = [];
  for (var i = 0; i <= m; i++) {
    dp[i] = [i];
  }
  for (var j = 0; j <= n; j++) {
    dp[0][j] = j;
  }
  for (var i2 = 1; i2 <= m; i2++) {
    for (var j2 = 1; j2 <= n; j2++) {
      if (a[i2 - 1] === b[j2 - 1]) {
        dp[i2][j2] = dp[i2 - 1][j2 - 1];
      } else {
        dp[i2][j2] = Math.min(dp[i2 - 1][j2], dp[i2][j2 - 1], dp[i2 - 1][j2 - 1]) + 1;
      }
    }
  }
  return dp[m][n];
}

function calculateSimilarity(a, b) {
  var s1 = a.toLowerCase().trim();
  var s2 = b.toLowerCase().trim();
  if (s1 === s2) return 1;
  var maxLen = Math.max(s1.length, s2.length);
  if (maxLen === 0) return 1;
  return 1 - levenshtein(s1, s2) / maxLen;
}

function navigateTo(pageId) {
  if (matchGame.timer) { clearInterval(matchGame.timer); matchGame.timer = null; }
  if (speedGame.timer) { clearInterval(speedGame.timer); speedGame.timer = null; }
  if (dailyChallenge.timer) { clearInterval(dailyChallenge.timer); dailyChallenge.timer = null; }
  var pages = document.querySelectorAll('.page');
  pages.forEach(function(p) { p.classList.remove('active'); });
  var target = document.getElementById(pageId);
  if (target) target.classList.add('active');
  var navItems = document.querySelectorAll('[data-page]');
  navItems.forEach(function(item) {
    if (item.getAttribute('data-page') === pageId.replace('page-', '')) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });
  if (pageId === 'page-home') updateHomeStats();
  if (pageId === 'page-progress') renderProgress();
  if (pageId === 'page-notebook') renderNotebook();
  if (pageId === 'page-dashboard') renderDashboard();
  if (pageId === 'page-studyplan') renderStudyPlan();
  if (pageId === 'page-leaderboard') renderLeaderboard();
  if (pageId === 'page-friends') renderFriends();
  if (pageId === 'page-admin') renderAdmin();
}

function updateHomeStats() {
  var el;
  el = document.getElementById('wordsLearned');
  if (el) el.textContent = state.learnedWords.length;
  el = document.getElementById('exercisesDone');
  if (el) el.textContent = state.questionRecords.length;
  el = document.getElementById('accuracyRate');
  if (el) {
    var correct = state.questionRecords.filter(function(r) { return r.correct; }).length;
    var total = state.questionRecords.length;
    el.textContent = total > 0 ? Math.round(correct / total * 100) + '%' : '0%';
  }
  el = document.getElementById('studyDays');
  if (el) el.textContent = state.studyDays.length;
  el = document.getElementById('streakCount');
  if (el) el.textContent = state.streak;
  el = document.getElementById('totalXP');
  if (el) el.textContent = state.xp;
  el = document.getElementById('levelBadge');
  if (el) el.textContent = 'Lv.' + state.level;
  renderOnboardingBanner();
  updateDailyGoal();
}

/* 新手引导条（用户价值 2026-11）：零学习记录且未测过水平的用户，
 * 首页顶部引导做水平测试（3 分钟，推荐起点）。关闭后本地记忆不再打扰。 */
function renderOnboardingBanner() {
  var home = document.getElementById('page-home');
  if (!home) return;
  var old = document.getElementById('onboardingBanner');
  if (old) old.parentNode.removeChild(old);

  var dismissed = false;
  try { dismissed = localStorage.getItem('leOnboardingDismissed') === '1'; } catch (e) {}
  var isNew = state.learnedWords.length === 0
    && state.questionRecords.length === 0
    && !state.testLevel;
  if (dismissed || !isNew) return;

  var banner = document.createElement('div');
  banner.id = 'onboardingBanner';
  banner.style.cssText = 'background:linear-gradient(135deg,#eef2ff,#fdf4ff);border:1px solid #c7d2fe;border-radius:12px;padding:14px 18px;margin:0 0 18px;display:flex;align-items:center;gap:14px;flex-wrap:wrap;';
  var text = document.createElement('div');
  text.style.cssText = 'flex:1;min-width:220px;font-size:14px;color:#3730a3;line-height:1.6;';
  text.textContent = '👋 欢迎来到 LearnEnglish！先花 3 分钟做个水平测试（A1-C2），我们会按你的水平推荐学习内容，避免起点太难或太简单。';
  var cta = document.createElement('button');
  cta.textContent = '开始测试';
  cta.style.cssText = 'background:#4f46e5;color:#fff;border:none;border-radius:8px;padding:9px 18px;font-size:14px;cursor:pointer;';
  cta.addEventListener('click', function() { navigateTo('page-test'); });
  var close = document.createElement('button');
  close.textContent = '×';
  close.setAttribute('aria-label', '关闭引导');
  close.style.cssText = 'background:transparent;border:none;color:#6366f1;font-size:20px;cursor:pointer;padding:4px 8px;line-height:1;';
  close.addEventListener('click', function() {
    try { localStorage.setItem('leOnboardingDismissed', '1'); } catch (e) {}
    if (banner.parentNode) banner.parentNode.removeChild(banner);
  });
  banner.appendChild(text);
  banner.appendChild(cta);
  banner.appendChild(close);
  home.insertBefore(banner, home.firstChild);
}

function updateDailyGoal() {
  var today = beijingDateOfTs(Date.now()); // 北京日界（UTC+8），与周报/统计口径一致
  if (state.dailyDate !== today) {
    state.dailyDate = today;
    state.dailyXpEarned = 0;
    saveState();
  }
  var bar = document.getElementById('dailyGoalBar');
  if (bar) bar.style.display = '';
  var progress = document.getElementById('goalProgress');
  var target = document.getElementById('goalTarget');
  var fill = document.getElementById('goalProgressFill');
  var earned = state.dailyXpEarned || 0;
  var pct = Math.min(100, (earned / state.dailyGoal) * 100);
  if (progress) progress.textContent = earned;
  if (target) target.textContent = state.dailyGoal;
  if (fill) fill.style.width = pct + '%';
  if (bar) {
    bar.setAttribute('aria-valuenow', earned);
    bar.setAttribute('aria-valuemax', state.dailyGoal);
    if (earned >= state.dailyGoal) bar.classList.add('goal-complete');
    else bar.classList.remove('goal-complete');
  }
}

function renderWordOfDay() {
  var allWords = [].concat(vocabularyData.beginner, vocabularyData.intermediate, vocabularyData.advanced);
  var today = new Date();
  var seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
  var idx = seed % allWords.length;
  var wod = allWords[idx];
  var container = document.getElementById('wordOfDay');
  if (!container) return;
  container.querySelector('.wod-word').textContent = wod.word;
  container.querySelector('.wod-phonetic').textContent = wod.phonetic;
  container.querySelector('.wod-meaning').textContent = wod.meaning;
  container.querySelector('.wod-example').textContent = wod.example;
}

function checkAchievements() {
  if (!state.achievementUnlocked) state.achievementUnlocked = [];
  achievements.forEach(function(ach) {
    if (state.achievementUnlocked.indexOf(ach.id) === -1) {
      if (ach.condition(state)) {
        state.achievementUnlocked.push(ach.id);
        showToast('Achievement Unlocked: ' + ach.name + '!', 'success');
        saveState();
      }
    }
  });
}

/* ===== 词汇跟读评分（Levenshtein 相似度）=====
 * 算法与 worker/src/utils/pronunciation.js 的 scoreWord 同源（60 分档区分
 * 近音词如 ship/sheep）；前端内联提炼避免为单个函数引入整模块。 */
function vocabNormalize(w) {
  return String(w).toLowerCase().replace(/[^a-z]/g, '');
}

function vocabLevenshtein(a, b) {
  var m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  var matrix = [], i, j;
  for (i = 0; i <= m; i++) { matrix[i] = [i]; }
  for (j = 0; j <= n; j++) { matrix[0][j] = j; }
  for (i = 1; i <= m; i++) {
    for (j = 1; j <= n; j++) {
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1)
      );
    }
  }
  return matrix[m][n];
}

function vocabScoreWord(expected, spoken) {
  var e = vocabNormalize(expected), s = vocabNormalize(spoken);
  if (!e || !s) return 0;
  if (e === s) return 100;
  var dist = vocabLevenshtein(e, s);
  var score = Math.max(0, Math.round((1 - dist / Math.max(e.length, s.length)) * 100));
  // worker 版语义：60 分以下判不匹配；这里原样返回分数由 UI 分档
  return score;
}

var vocabModule = {
  currentLevel: 'beginner',
  currentIndex: 0,
  words: [],
  flipped: false,
  known: 0,
  unknown: 0,
  started: false,
  reviewMode: false,
  autoSpeak: false,

  init: function() {
    var self = this;
    var levelEl = document.getElementById('vocabLevel');
    if (levelEl) {
      // 级别记忆：优先消费测评页带来的预设（leVocabLevelPreset，命中即用——
      // 否则会被旧的 currentLevel 默认值 beginner 反转覆盖），否则恢复用户上次手动选择
      var preset = null;
      try { preset = localStorage.getItem('leVocabLevelPreset'); } catch (e) {}
      if (preset) {
        this.currentLevel = preset;
        levelEl.value = preset;
      } else {
        try {
          var saved = localStorage.getItem('leVocabLevel');
          if (saved && saved !== this.currentLevel) {
            this.currentLevel = saved;
            levelEl.value = saved;
          }
        } catch (e) {}
      }
      try { localStorage.removeItem('leVocabLevelPreset'); } catch (e) {}
      levelEl.addEventListener('change', function() {
        self.currentLevel = this.value;
        try { localStorage.setItem('leVocabLevel', this.value); } catch (e) {}
      });
    }
    var startBtn = document.getElementById('startVocab');
    if (startBtn) startBtn.addEventListener('click', function() { self.start(); });
    var reviewBtn = document.getElementById('reviewVocab');
    if (reviewBtn) reviewBtn.addEventListener('click', function() { self.startReview(); });
    var nextBtn = document.getElementById('nextVocab');
    if (nextBtn) nextBtn.addEventListener('click', function() { self.next(); });
    var speakBtn = document.getElementById('speakWord');
    if (speakBtn) speakBtn.addEventListener('click', function() { self.speakCurrent(); });
    var knowBtn = document.getElementById('btnKnow');
    if (knowBtn) knowBtn.addEventListener('click', function() { self.markKnown(); });
    var dontKnowBtn = document.getElementById('btnDontKnow');
    if (dontKnowBtn) dontKnowBtn.addEventListener('click', function() { self.markDontKnow(); });
    // 跟读评分（浏览器能力检测：不支持语音识别的浏览器隐藏按钮，不占版面）
    var shadowBtn = document.getElementById('btnShadow');
    if (shadowBtn) {
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        shadowBtn.style.display = 'none';
      } else {
        shadowBtn.addEventListener('click', function() { self.startShadow(); });
      }
    }
    var autoSpeakEl = document.getElementById('autoSpeakToggle');
    if (autoSpeakEl) {
      try { this.autoSpeak = localStorage.getItem('leAutoSpeak') === '1'; } catch (e) {}
      autoSpeakEl.checked = this.autoSpeak;
      autoSpeakEl.addEventListener('change', function() {
        self.autoSpeak = this.checked;
        try { localStorage.setItem('leAutoSpeak', self.autoSpeak ? '1' : '0'); } catch (e) {}
      });
    }
    this.updateReviewBadge();
  },

  /* 今日待复习徽标：接通本地记忆曲线引擎（此前引擎存在但无任何入口） */
  updateReviewBadge: function() {
    var btn = document.getElementById('reviewVocab');
    if (!btn) return;
    var due = 0;
    try { due = SpacedRepetition.getWordsToReview().length; } catch (e) {}
    btn.textContent = '今日复习 (' + due + ')';
    btn.disabled = due === 0;
    btn.title = due === 0 ? '暂无待复习单词——先学几个新词吧' : '根据记忆曲线，今天有 ' + due + ' 个单词到了最佳复习时点';
  },

  /* 复习模式：只出记忆曲线判定的待复习词（跨级别桶查找词条） */
  startReview: function() {
    var dueWords = SpacedRepetition.getWordsToReview();
    var pool = [].concat(
      vocabularyData.beginner || [],
      vocabularyData.intermediate || [],
      vocabularyData.advanced || []
    );
    var dueSet = {};
    dueWords.forEach(function(d) { dueSet[d.word] = true; });
    var found = pool.filter(function(w) { return dueSet[w.word]; });
    if (found.length === 0) {
      showToast('暂无待复习单词，先学几个新词吧', 'info');
      return;
    }
    this.startWithWords(found, true);
  },

  /* 定制词集入口（错题本联动）：接收词条数组进入学习态。
   * requeue=false 时错词不重复本轮重现（错题本复习本就是重练场景）。 */
  startWithWords: function(entries, requeue) {
    if (!entries || entries.length === 0) {
      showToast('没有可复习的词', 'info');
      return;
    }
    this.words = shuffleArray(entries.slice());
    this.currentIndex = 0;
    this.known = 0;
    this.unknown = 0;
    this.started = true;
    this.flipped = false;
    this.reviewMode = true;
    this._noRequeue = !requeue;
    this.renderCard();
    this.updateProgress();
  },

  start: function() {
    var levelEl = document.getElementById('vocabLevel');
    this.currentLevel = levelEl ? levelEl.value : 'beginner';
    var countEl = document.getElementById('vocabCount');
    var count = countEl ? parseInt(countEl.value) : 20;
    var allWords = vocabularyData[this.currentLevel] || vocabularyData.beginner;
    this.words = shuffleArray(allWords.slice());
    if (count > 0) this.words = this.words.slice(0, count);
    this.currentIndex = 0;
    this.known = 0;
    this.unknown = 0;
    this.started = true;
    this.flipped = false;
    this.reviewMode = false;
    this._noRequeue = false;
    this.renderCard();
    this.updateProgress();
  },

  renderCard: function() {
    if (this.currentIndex >= this.words.length) {
      this.showResults();
      return;
    }
    var word = this.words[this.currentIndex];
    var flashcard = document.getElementById('flashcard');
    if (flashcard) flashcard.classList.remove('flipped');
    this.flipped = false;
    var actions = document.getElementById('vocabActions');
    if (actions) actions.style.display = 'none';
    var nextBtn = document.getElementById('nextVocab');
    if (nextBtn) nextBtn.disabled = true;
    var vocabWord = document.getElementById('vocabWord');
    if (vocabWord) vocabWord.textContent = word.word;
    var vocabPhonetic = document.getElementById('vocabPhonetic');
    if (vocabPhonetic) vocabPhonetic.textContent = word.phonetic;
    var vocabMeaning = document.getElementById('vocabMeaning');
    if (vocabMeaning) vocabMeaning.textContent = word.meaning;
    var vocabExample = document.getElementById('vocabExample');
    if (vocabExample) vocabExample.textContent = word.example;
    // 跟读区复位 + 中止在途识别（防上张卡的识别结果记到这张卡）
    this.abortShadow();
    var actions = document.getElementById('vocabActions');
    if (actions) actions.style.display = 'none';
    var fc = document.getElementById('flashcard');
    if (fc) {
      var self = this;
      fc.onclick = function() {
        self.flipCard();
      };
      fc.onkeydown = function(e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation(); // 冒泡到 document 的全局键盘分支会再翻一次（双触发互相抵消）
          self.flipCard();
        }
      };
    }
    if (this.autoSpeak && typeof speak === 'function') {
      try { speak(word.word); } catch (e) {}
    }
  },

  flipCard: function() {
    var flashcard = document.getElementById('flashcard');
    if (flashcard) {
      flashcard.classList.toggle('flipped');
      this.flipped = !this.flipped;
      if (this.flipped) {
        var actions = document.getElementById('vocabActions');
        if (actions) actions.style.display = 'flex';
      }
    }
  },

  speakCurrent: function() {
    if (this.currentIndex < this.words.length) {
      speak(this.words[this.currentIndex].word);
    }
  },

  /* 跟读评分：语音识别 → Levenshtein 相似度 → 分档反馈（背面结果区）。
   * 捕获词快照传入回调：识别 pending 期间翻卡时 abort 在途识别，
   * 防止分数记到下一张卡（或最后一张卡后越界崩溃）。 */
  _shadowRecog: null,

  startShadow: function() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR || this.currentIndex >= this.words.length) return;
    var self = this;
    var word = this.words[this.currentIndex].word; // 快照：回调闭包持有，不随 currentIndex 漂移
    var btn = document.getElementById('btnShadow');
    var resultEl = document.getElementById('shadowResult');
    if (btn) { btn.disabled = true; btn.textContent = '🎤 请跟读…'; }
    if (resultEl) resultEl.style.display = 'none';
    if (this._shadowRecog) { try { this._shadowRecog.abort(); } catch (e) {} }

    var recog = new SR();
    this._shadowRecog = recog;
    recog.lang = 'en-US';
    recog.interimResults = false;
    recog.maxAlternatives = 3;
    recog.onresult = function(event) {
      var spoken = event.results[0][0].transcript;
      self.showShadowScore(word, spoken);
    };
    recog.onerror = function(event) {
      if (btn) { btn.disabled = false; btn.textContent = '🎤 跟读这个词'; }
      if (event.error !== 'no-speech' && resultEl) {
        resultEl.style.display = '';
        resultEl.textContent = '识别失败（' + event.error + '），请检查麦克风权限后重试';
      }
    };
    recog.onend = function() {
      if (btn && !self._shadowDone) { btn.disabled = false; btn.textContent = '🎤 跟读这个词'; }
    };
    this._shadowDone = false;
    try { recog.start(); } catch (e) {
      if (btn) { btn.disabled = false; btn.textContent = '🎤 跟读这个词'; }
    }
  },

  showShadowScore: function(word, spoken) {
    this._shadowDone = true;
    var score = vocabScoreWord(word, spoken);
    var resultEl = document.getElementById('shadowResult');
    if (!resultEl) return;
    resultEl.style.display = '';
    var tier = score >= 85 ? ['🎯', '#bbf7d0', '发音很棒！'] : score >= 60 ? ['👍', '#fde68a', '不错！更接近 "' + word + '" 试试'] : ['💪', '#fecaca', '再听一遍发音，跟读试试'];
    resultEl.innerHTML = tier[0] + ' <b>' + score + ' 分</b> <span style="opacity:.85;">（你说: "' + escapeHtml(spoken) + '"）</span>' +
      '<div style="font-size:13px;color:' + tier[1] + ';">' + tier[2] + '</div>';
  },

  /* 翻卡/推进时中止在途跟读识别（防竞态） */
  abortShadow: function() {
    if (this._shadowRecog) {
      try { this._shadowRecog.abort(); } catch (e) {}
      this._shadowRecog = null;
    }
    var btn = document.getElementById('btnShadow');
    if (btn) { btn.disabled = false; btn.textContent = '🎤 跟读这个词'; }
    var resultEl = document.getElementById('shadowResult');
    if (resultEl) { resultEl.style.display = 'none'; resultEl.innerHTML = ''; }
  },

  /* 词条实际所属级别桶（复习模式下词条可能来自任意桶，统计不能记错） */
  bucketOfWord: function(wordText) {
    var keys = ['beginner', 'intermediate', 'advanced'];
    for (var i = 0; i < keys.length; i++) {
      var arr = vocabularyData[keys[i]] || [];
      for (var j = 0; j < arr.length; j++) {
        if (arr[j].word === wordText) return keys[i];
      }
    }
    return this.currentLevel;
  },

  markKnown: function() {
    this.known++;
    var word = this.words[this.currentIndex];
    if (state.learnedWords.indexOf(word.word) === -1) {
      state.learnedWords.push(word.word);
      if (!state.vocabStats) state.vocabStats = { beginner: 0, intermediate: 0, advanced: 0 };
      var bucket = this.bucketOfWord(word.word);
      state.vocabStats[bucket] = (state.vocabStats[bucket] || 0) + 1;
      state.categoryStats.vocabulary = (state.categoryStats.vocabulary || 0) + 1;
    }
    state.questionRecords.push({ type: 'vocabulary', word: word.word, level: this.bucketOfWord(word.word), correct: true, timestamp: Date.now() });
    // 错词重现轮答对不再重复发 XP（首次学习时已发）
    if (!word._requeue) addXP(10);
    recordStudyDay();
    saveState();
    checkAchievements();
    this.next();
  },

  markDontKnow: function() {
    this.unknown++;
    var word = this.words[this.currentIndex];
    state.questionRecords.push({ type: 'vocabulary', word: word.word, level: this.bucketOfWord(word.word), correct: false, timestamp: Date.now() });
    // 错题云备份（节流上报，游客/离线自动跳过）
    collectWrongNote({ type: 'vocabulary', word: word.word, question: '「' + word.word + '」的中文意思是？', userAnswer: '不认识', correctAnswer: word.meaning || '' });
    // 学习闭环：不认识的词排到本轮队尾再来一次（只重现一次，防死循环；
    // 错题本复习场景 _noRequeue=true 不重复——重练本身即是复习）
    if (!word._requeue && !this._noRequeue) {
      var clone = {};
      for (var k in word) clone[k] = word[k];
      clone._requeue = true;
      this.words.push(clone);
    }
    recordStudyDay();
    saveState();
    this.next();
  },

  next: function() {
    this.currentIndex++;
    this.flipped = false;
    this.renderCard();
    this.updateProgress();
  },

  updateProgress: function() {
    var fill = document.getElementById('vocabProgressFill');
    var text = document.getElementById('vocabProgressText');
    if (fill) {
      var pct = this.words.length ? (this.currentIndex / this.words.length) * 100 : 0;
      fill.style.width = pct + '%';
    }
    if (text) {
      text.textContent = (this.reviewMode ? '🔄 复习 ' : '') + this.currentIndex + ' / ' + this.words.length;
    }
  },

  showResults: function() {
    var learnedGrid = document.getElementById('learnedWordsGrid');
    if (learnedGrid) {
      learnedGrid.innerHTML = '';
      this.words.filter(function(w) { return !w._requeue; }).forEach(function(w) {
        var div = document.createElement('div');
        div.className = 'learned-word-card';
        div.textContent = w.word;
        div.title = w.meaning;
        learnedGrid.appendChild(div);
      });
    }
    var countEl = document.getElementById('learnedCount');
    if (countEl) countEl.textContent = state.learnedWords.length;

    // 学习小结卡（替换旧 toast）：本轮认得/待巩固/正确率，错词已排入记忆曲线
    var gridParent = learnedGrid ? learnedGrid.parentNode : null;
    if (gridParent) {
      var old = document.getElementById('vocabSessionSummary');
      if (old) old.parentNode.removeChild(old);
      var total = this.known + this.unknown;
      var acc = total ? Math.round(this.known / total * 100) : 0;
      var box = document.createElement('div');
      box.id = 'vocabSessionSummary';
      box.style.cssText = 'background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:14px 18px;margin:14px 0;font-size:14px;color:#166534;line-height:1.9;';
      var lines = (this.reviewMode ? '🔄 <b>复习轮完成！</b>' : '🎉 <b>本轮学习完成！</b>')
        + '认得 <b>' + this.known + '</b> 个 · 待巩固 <b>' + this.unknown + '</b> 个 · 正确率 <b>' + acc + '%</b>';
      if (this.unknown > 0) {
        lines += this._noRequeue
          ? '<br>📌 没认出的词已记入记忆曲线，会安排下次复习。'
          : '<br>📌 没认出的词刚才已经让你又过了一遍，并会按记忆曲线安排下次复习。';
      }
      box.innerHTML = lines;
      gridParent.insertBefore(box, learnedGrid);
    }
    showToast(this.reviewMode ? '复习完成！认得 ' + this.known + ' 个' : '学习完成！新认得 ' + this.known + ' 个词', 'success');
    this.started = false;
    this.reviewMode = false;
    this._noRequeue = false;
    this.updateReviewBadge();
  }
};

/* ===== 领域词汇（domain vocabulary）：词表 / 闪卡 / 测验 / 情景关联 ===== */
var domainVocabModule = {
  domainIdx: 0,
  subIdx: 0,
  tab: 'list',
  cards: [],
  cardIdx: 0,
  flipped: false,
  quiz: null,

  domains: function() {
    return (typeof DOMAIN_VOCAB !== 'undefined') ? DOMAIN_VOCAB : [];
  },

  bucketOf: function(lv) {
    var l = (lv || 'B1').charAt(0).toUpperCase();
    if (l === 'A') return 'beginner';
    if (l === 'B') return 'intermediate';
    return 'advanced';
  },

  wordKey: function(dom, sub, w) {
    return 'dv-' + dom + '-' + sub + '-' + w.w;
  },

  currentWords: function() {
    var d = this.domains()[this.domainIdx];
    if (!d || !d.subs[this.subIdx]) return [];
    return d.subs[this.subIdx].words;
  },

  init: function() {
    var self = this;
    // 模式切换
    var btnLevel = document.getElementById('modeBtnLevel');
    var btnDomain = document.getElementById('modeBtnDomain');
    if (btnLevel && btnDomain) {
      btnLevel.addEventListener('click', function() { self.switchMode('level'); });
      btnDomain.addEventListener('click', function() { self.switchMode('domain'); });
    }
    // 领域下拉
    var domSel = document.getElementById('domainSelect');
    if (domSel) {
      domSel.innerHTML = '';
      this.domains().forEach(function(d, i) {
        var opt = document.createElement('option');
        opt.value = String(i);
        opt.textContent = d.icon + ' ' + d.name;
        domSel.appendChild(opt);
      });
      domSel.addEventListener('change', function() {
        self.domainIdx = parseInt(this.value, 10) || 0;
        self.subIdx = 0;
        self.renderSubcats();
        self.renderTab();
      });
    }
    // 方式 tabs
    document.querySelectorAll('.domain-tab').forEach(function(t) {
      t.addEventListener('click', function() {
        document.querySelectorAll('.domain-tab').forEach(function(x) { x.classList.remove('active'); x.setAttribute('aria-selected', 'false'); });
        this.classList.add('active');
        this.setAttribute('aria-selected', 'true');
        self.tab = this.getAttribute('data-dtab');
        self.renderTab();
      });
    });
    // 搜索
    var search = document.getElementById('domainSearch');
    if (search) search.addEventListener('input', function() { self.renderList(); });
    // 闪卡
    var flashStart = document.getElementById('domainFlashStart');
    if (flashStart) flashStart.addEventListener('click', function() { self.startFlash(); });
    var card = document.getElementById('domainFlashcard');
    if (card) {
      card.addEventListener('click', function(e) {
        if (e.target && e.target.id === 'domainFlashSpeak') return;
        self.flipped = !self.flipped;
        self.renderCard();
      });
    }
    var speakBtn = document.getElementById('domainFlashSpeak');
    if (speakBtn) {
      speakBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        var w = self.cards[self.cardIdx];
        if (w) speak(w.w);
      });
    }
    var knowBtn = document.getElementById('domainBtnKnow');
    if (knowBtn) knowBtn.addEventListener('click', function() { self.markKnown(); });
    var dontBtn = document.getElementById('domainBtnDontKnow');
    if (dontBtn) dontBtn.addEventListener('click', function() { self.markDontKnow(); });
    // 测验
    var quizStart = document.getElementById('domainQuizStart');
    if (quizStart) quizStart.addEventListener('click', function() { self.startQuiz(); });
    this.renderSubcats();
  },

  switchMode: function(mode) {
    var btnLevel = document.getElementById('modeBtnLevel');
    var btnDomain = document.getElementById('modeBtnDomain');
    var levelBox = document.getElementById('vocabLevelMode');
    var domainBox = document.getElementById('vocabDomainMode');
    var isDomain = mode === 'domain';
    if (btnLevel && btnDomain) {
      btnLevel.classList.toggle('active', !isDomain);
      btnDomain.classList.toggle('active', isDomain);
      btnLevel.setAttribute('aria-selected', isDomain ? 'false' : 'true');
      btnDomain.setAttribute('aria-selected', isDomain ? 'true' : 'false');
    }
    if (levelBox) levelBox.style.display = isDomain ? 'none' : '';
    if (domainBox) domainBox.style.display = isDomain ? '' : 'none';
    if (isDomain) this.renderTab();
  },

  renderSubcats: function() {
    var self = this;
    var box = document.getElementById('domainSubcats');
    var d = this.domains()[this.domainIdx];
    if (!box || !d) return;
    box.innerHTML = '';
    d.subs.forEach(function(sub, i) {
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'domain-chip' + (i === self.subIdx ? ' active' : '');
      chip.textContent = sub.name + ' (' + sub.words.length + ')';
      chip.addEventListener('click', function() {
        self.subIdx = i;
        self.renderSubcats();
        self.renderTab();
      });
      box.appendChild(chip);
    });
    this.renderScenarioLinks();
  },

  renderScenarioLinks: function() {
    var box = document.getElementById('domainScenarioLinks');
    var d = this.domains()[this.domainIdx];
    if (!box) return;
    box.innerHTML = '';
    if (!d || !d.scenarios || d.scenarios.length === 0) return;
    var label = document.createElement('span');
    label.className = 'domain-scenario-label';
    label.textContent = '配套情景对话：';
    box.appendChild(label);
    d.scenarios.forEach(function(s) {
      var a = document.createElement('button');
      a.type = 'button';
      a.className = 'domain-scenario-link';
      a.textContent = '💬 ' + s.title + '（' + s.hint + '）';
      a.addEventListener('click', function() {
        navigateTo('page-speaking');
        showToast('请在「情景对话」列表中选择：' + s.title, 'info');
      });
      box.appendChild(a);
    });
  },

  renderTab: function() {
    document.querySelectorAll('.domain-panel').forEach(function(p) { p.classList.remove('active'); });
    var panel = document.getElementById('dpanel-' + this.tab);
    if (panel) panel.classList.add('active');
    if (this.tab === 'list') this.renderList();
    if (this.tab === 'flash' && this.cards.length === 0) {
      var w = document.getElementById('domainFlashWord');
      var sub = this.domains()[this.domainIdx] && this.domains()[this.domainIdx].subs[this.subIdx];
      if (w) w.textContent = sub ? '点击「开始闪卡」学习「' + sub.name + '」' : '选择领域开始';
    }
    if (this.tab === 'quiz') {
      var intro = document.getElementById('domainQuizIntro');
      var area = document.getElementById('domainQuizArea');
      if (intro) intro.style.display = '';
      if (area) area.innerHTML = '';
      this.quiz = null;
    }
  },

  renderList: function() {
    var self = this;
    var listEl = document.getElementById('domainWordList');
    if (!listEl) return;
    var q = (document.getElementById('domainSearch').value || '').trim().toLowerCase();
    var d = this.domains()[this.domainIdx];
    if (!d) return;
    listEl.innerHTML = '';
    this.currentWords().forEach(function(w) {
      if (q && w.w.toLowerCase().indexOf(q) === -1 && w.z.indexOf(q) === -1) return;
      var key = self.wordKey(d.id, d.subs[self.subIdx].id, w);
      var learned = state && state.learnedWords && state.learnedWords.indexOf(key) !== -1;
      var row = document.createElement('div');
      row.className = 'domain-word-row' + (learned ? ' learned' : '');
      row.innerHTML =
        '<div class="dw-main"><span class="dw-word">' + escapeHtml(w.w) + '</span>' +
        '<span class="dw-phonetic">' + escapeHtml(w.p) + '</span>' +
        '<button type="button" class="btn-speak dw-speak" title="发音">🔊</button></div>' +
        '<div class="dw-zh">' + escapeHtml(w.z) + (learned ? ' <span class="dw-learned-tag">已掌握</span>' : '') + '</div>' +
        '<div class="dw-example">' + escapeHtml(w.e) + '</div>';
      var speakB = row.querySelector('.dw-speak');
      speakB.addEventListener('click', function() { speak(w.w); });
      listEl.appendChild(row);
    });
    if (listEl.children.length === 0) {
      listEl.innerHTML = '<p class="dw-empty">没有匹配的词条</p>';
    }
  },

  startFlash: function() {
    var sub = this.domains()[this.domainIdx] && this.domains()[this.domainIdx].subs[this.subIdx];
    if (!sub) return;
    this.cards = sub.words.slice();
    for (var i = this.cards.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = this.cards[i]; this.cards[i] = this.cards[j]; this.cards[j] = t;
    }
    this.cardIdx = 0;
    this.flipped = false;
    this.renderCard();
  },

  renderCard: function() {
    var w = this.cards[this.cardIdx];
    var wordEl = document.getElementById('domainFlashWord');
    var phEl = document.getElementById('domainFlashPhonetic');
    var meanEl = document.getElementById('domainFlashMeaning');
    var exEl = document.getElementById('domainFlashExample');
    var card = document.getElementById('domainFlashcard');
    var actions = document.getElementById('domainFlashActions');
    var prog = document.getElementById('domainFlashProgress');
    if (!wordEl) return;
    if (!w) {
      wordEl.textContent = '本子类闪卡完成 🎉';
      phEl.textContent = '';
      meanEl.textContent = '';
      exEl.textContent = '';
      if (card) card.classList.remove('flipped');
      if (actions) actions.style.display = 'none';
      if (prog) prog.textContent = this.cards.length + ' / ' + this.cards.length;
      return;
    }
    if (card) card.classList.toggle('flipped', this.flipped);
    wordEl.textContent = w.w;
    phEl.textContent = w.p;
    meanEl.textContent = w.z;
    exEl.textContent = w.e;
    if (actions) actions.style.display = '';
    if (prog) prog.textContent = (this.cardIdx + 1) + ' / ' + this.cards.length;
  },

  _accountWord: function(correct) {
    var d = this.domains()[this.domainIdx];
    var sub = d && d.subs[this.subIdx];
    var w = this.cards[this.cardIdx];
    if (!d || !sub || !w) return;
    var key = this.wordKey(d.id, sub.id, w);
    var bucket = this.bucketOf(w.lv);
    if (correct && state.learnedWords.indexOf(key) === -1) {
      state.learnedWords.push(key);
      if (!state.vocabStats) state.vocabStats = { beginner: 0, intermediate: 0, advanced: 0 };
      state.vocabStats[bucket] = (state.vocabStats[bucket] || 0) + 1;
      state.categoryStats.vocabulary = (state.categoryStats.vocabulary || 0) + 1;
    }
    state.questionRecords.push({ type: 'vocabulary', word: w.w, level: bucket, correct: correct, timestamp: Date.now() });
    if (!correct) {
      // 错题云备份（子类域闪卡"不认识"）
      collectWrongNote({ type: 'vocabulary', word: w.w, question: '「' + w.w + '」的中文意思是？', userAnswer: '不认识', correctAnswer: w.z || '' });
    }
  },

  markKnown: function() {
    this._accountWord(true);
    addXP(10);
    recordStudyDay();
    saveState();
    checkAchievements();
    this.cardIdx++;
    this.flipped = false;
    this.renderCard();
  },

  markDontKnow: function() {
    this._accountWord(false);
    recordStudyDay();
    saveState();
    this.cardIdx++;
    this.flipped = false;
    this.renderCard();
  },

  startQuiz: function() {
    var d = this.domains()[this.domainIdx];
    var sub = d && d.subs[this.subIdx];
    if (!sub || sub.words.length < 4) {
      showToast('当前子类词条不足，无法生成测验', 'warning');
      return;
    }
    var pool = sub.words.slice();
    // 备选项不足时用全领域词补
    if (d) {
      d.subs.forEach(function(s) {
        if (s.id !== sub.id) pool = pool.concat(s.words);
      });
    }
    var picked = sub.words.slice();
    for (var i = picked.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = picked[i]; picked[i] = picked[j]; picked[j] = t;
    }
    picked = picked.slice(0, 10);
    this.quiz = { idx: 0, correct: 0, questions: picked.map(function(w) {
      var enToZh = Math.random() < 0.5;
      var opts = [w];
      var guard = 0;
      while (opts.length < 4 && guard < 200) {
        guard++;
        var cand = pool[Math.floor(Math.random() * pool.length)];
        if (cand && opts.indexOf(cand) === -1) opts.push(cand);
      }
      for (var k = opts.length - 1; k > 0; k--) {
        var m = Math.floor(Math.random() * (k + 1));
        var tt = opts[k]; opts[k] = opts[m]; opts[m] = tt;
      }
      return { target: w, options: opts, enToZh: enToZh };
    }) };
    var intro = document.getElementById('domainQuizIntro');
    if (intro) intro.style.display = 'none';
    this.renderQuiz();
  },

  renderQuiz: function() {
    var self = this;
    var area = document.getElementById('domainQuizArea');
    if (!area || !this.quiz) return;
    area.innerHTML = '';
    if (this.quiz.idx >= this.quiz.questions.length) {
      var total = this.quiz.questions.length;
      var score = this.quiz.correct;
      var head = document.createElement('div');
      head.className = 'domain-quiz-result';
      head.innerHTML = '<h3>测验完成：' + score + ' / ' + total + '（' + Math.round(score / total * 100) + '%）</h3>' +
        '<p>共获得 ' + (score * 5) + ' XP</p>';
      area.appendChild(head);
      return;
    }
    var q = this.quiz.questions[this.quiz.idx];
    var prog = document.createElement('div');
    prog.className = 'domain-quiz-progress';
    prog.textContent = '第 ' + (this.quiz.idx + 1) + ' / ' + this.quiz.questions.length + ' 题';
    var stem = document.createElement('div');
    stem.className = 'domain-quiz-stem';
    stem.textContent = q.enToZh ? ('「' + q.target.w + '」的中文意思是？') : ('「' + q.target.z + '」对应的英文是？');
    area.appendChild(prog);
    area.appendChild(stem);
    q.options.forEach(function(opt) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'domain-quiz-opt';
      btn.textContent = q.enToZh ? opt.z : (opt.w + '  ' + opt.p);
      btn.addEventListener('click', function() {
        var correct = opt === q.target;
        if (correct) {
          self.quiz.correct++;
          addXP(5);
        }
        state.questionRecords.push({ type: 'vocabulary', word: q.target.w, level: self.bucketOf(q.target.lv), correct: correct, timestamp: Date.now() });
        if (!correct) {
          // 错题云备份（子类域测验答错）
          collectWrongNote({
            type: 'vocabulary',
            word: q.target.w,
            question: q.enToZh ? ('「' + q.target.w + '」的中文意思是？') : ('「' + q.target.z + '」对应的英文是？'),
            userAnswer: q.enToZh ? opt.z : opt.w,
            correctAnswer: q.enToZh ? q.target.z : (q.target.w + ' ' + q.target.p)
          });
        }
        recordStudyDay();
        saveState();
        checkAchievements();
        Array.prototype.forEach.call(area.querySelectorAll('.domain-quiz-opt'), function(b) { b.disabled = true; });
        this.classList.add(correct ? 'correct' : 'wrong');
        if (!correct) {
          var reveal = document.createElement('div');
          reveal.className = 'domain-quiz-reveal';
          reveal.textContent = '正确答案：' + (q.enToZh ? q.target.z : q.target.w + ' ' + q.target.p);
          area.appendChild(reveal);
        }
        var next = document.createElement('button');
        next.type = 'button';
        next.className = 'btn btn-primary domain-quiz-next';
        next.textContent = self.quiz.idx === self.quiz.questions.length - 1 ? '查看结果' : '下一题';
        next.addEventListener('click', function() {
          self.quiz.idx++;
          self.renderQuiz();
        });
        area.appendChild(next);
      });
      area.appendChild(btn);
    });
  }
};

var grammarModule = {
  currentTopic: null,
  questions: [],
  currentIndex: 0,
  score: 0,
  answered: false,
  _serverSession: null,       // 服务器测验会话 { id, startedAt, answers }
  _serverTopicsLoaded: false, // 服务器主题是否已尝试并入下拉框
  _serverTopicInfo: {},       // serverTopicId -> { title, level, exercise_count }
  _serverFallbackToastShown: false,

  /* 服务器优先开关：仅登录（有 token）且非游客模式时启用；游客模式保持纯本地 */
  _serverAvailable: function() {
    return typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn() &&
      typeof authModule !== 'undefined' && !authModule.isGuestMode();
  },

  _toastServerFallbackOnce: function(msg) {
    if (this._serverFallbackToastShown) return;
    this._serverFallbackToastShown = true;
    showToast(msg, 'warning');
  },

  init: function() {
    var self = this;
    var topicEl = document.getElementById('grammarTopic');
    if (topicEl) {
      topicEl.innerHTML = '<option value="">Select a topic...</option>';
      Object.keys(grammarData).forEach(function(key) {
        var opt = document.createElement('option');
        opt.value = key;
        opt.textContent = grammarData[key].name;
        topicEl.appendChild(opt);
      });
    }
    var startBtn = document.getElementById('startGrammar');
    if (startBtn) startBtn.addEventListener('click', function() { self.start(); });
    var nextBtn = document.getElementById('nextGrammar');
    if (nextBtn) nextBtn.addEventListener('click', function() { self.next(); });
    var retryBtn = document.getElementById('retryGrammar');
    if (retryBtn) retryBtn.addEventListener('click', function() { self.retry(); });
    this.augmentServerTopics();
  },

  /* 登录用户：把服务器语法主题追加到下拉框（value 形如 server:<id>）。
     失败静默，本地主题不受影响；未登录/游客不调用。 */
  augmentServerTopics: function() {
    if (this._serverTopicsLoaded || !this._serverAvailable()) return;
    this._serverTopicsLoaded = true;
    var self = this;
    var topicEl = document.getElementById('grammarTopic');
    if (!topicEl) return;
    apiAdapter.getGrammarTopics().then(function(res) {
      var data = res.ok ? res.data : null;
      if (!data || !data.success || !data.topics) return;
      var topics = data.topics.filter(function(t) {
        return t && t.id && (t.exercise_count || 0) >= 3; // quiz/start 至少需要 3 题
      });
      if (!topics.length) return;
      var sep = document.createElement('option');
      sep.disabled = true;
      sep.textContent = '── 服务器题库 ──';
      topicEl.appendChild(sep);
      topics.forEach(function(t) {
        self._serverTopicInfo[t.id] = t;
        var opt = document.createElement('option');
        opt.value = 'server:' + t.id;
        opt.textContent = t.title + '（' + (t.level || '') + '）';
        topicEl.appendChild(opt);
      });
    }).catch(function() { /* 网络失败静默：仅保留本地主题 */ });
  },

  start: function() {
    var topicEl = document.getElementById('grammarTopic');
    var topic = topicEl ? topicEl.value : '';
    if (!topic) {
      showToast('Please select a grammar topic', 'warning');
      return;
    }
    this.augmentServerTopics(); // 登录较晚时懒加载服务器主题（幂等）
    if (topic.indexOf('server:') === 0) {
      this.startServerQuiz(parseInt(topic.substring(7), 10));
      return;
    }
    this._clearServerReview();
    this.currentTopic = topic;
    this.questions = shuffleArray(grammarData[topic].questions);
    this.currentIndex = 0;
    this.score = 0;
    this.answered = false;
    var result = document.getElementById('grammarResult');
    if (result) result.style.display = 'none';
    var question = document.getElementById('grammarQuestion');
    if (question) question.style.display = '';
    this.renderQuestion();
    this.updateProgress();
  },

  /* 服务器优先出题：POST /api/grammar/quiz/start。
     正确答案不下发，答题只记录选择，交卷时由 /quiz/:id/submit 统一判分。
     失败（离线/题量不足/无选择题）回退本地题库。 */
  startServerQuiz: function(serverTopicId) {
    var self = this;
    var info = this._serverTopicInfo[serverTopicId];
    var count = Math.max(3, Math.min(info && info.exercise_count ? info.exercise_count : 3, 10));
    var result = document.getElementById('grammarResult');
    if (result) result.style.display = 'none';
    this._clearServerReview();
    var question = document.getElementById('grammarQuestion');
    if (question) question.style.display = '';
    var textEl = document.getElementById('grammarQuestionText');
    if (textEl) textEl.textContent = '正在从服务器加载题目...';
    var optionsEl = document.getElementById('grammarOptions');
    if (optionsEl) optionsEl.innerHTML = '';
    var feedback = document.getElementById('grammarFeedback');
    if (feedback) { feedback.style.display = 'none'; feedback.textContent = ''; }
    var nextBtn = document.getElementById('nextGrammar');
    if (nextBtn) nextBtn.style.display = 'none';

    apiAdapter.startGrammarQuiz({ topicId: serverTopicId, questionCount: count }).then(function(res) {
      var data = res.ok ? res.data : null;
      var mapped = data ? self.mapServerQuestions(data.questions || []) : [];
      if (!data || !data.sessionId || mapped.length === 0) {
        self.fallbackToLocal('服务器题目加载失败，已切换到本地题库');
        return;
      }
      self._serverSession = { id: data.sessionId, startedAt: Date.now(), answers: [] };
      self.currentTopic = 'server:' + serverTopicId + (info && info.title ? ' ' + info.title : '');
      self.questions = mapped;
      self.currentIndex = 0;
      self.score = 0;
      self.answered = false;
      if (result) result.style.display = 'none';
      self.renderQuestion();
      self.updateProgress();
    }).catch(function() {
      self.fallbackToLocal('服务器题目加载失败，已切换到本地题库');
    });
  },

  /* 服务器题目 → 现有渲染结构；只保留前端支持的四选一题型 */
  mapServerQuestions: function(list) {
    var mapped = [];
    list.forEach(function(q) {
      if (!q || !q.id || q.questionType !== 'multiple_choice') return;
      var opts = q.options;
      if (typeof opts === 'string') {
        try { opts = JSON.parse(opts); } catch (e) { return; }
      }
      if (!Array.isArray(opts) || opts.length < 2) return;
      mapped.push({
        question: q.questionText || '',
        options: opts,
        answer: -1, // 服务器不下发正确答案，交卷后统一判分
        serverId: q.id,
        serverType: q.questionType,
        selected: -1
      });
    });
    return mapped;
  },

  /* 回退本地题库：随机选一个本地主题继续练习 */
  fallbackToLocal: function(msg) {
    this._serverSession = null;
    this._toastServerFallbackOnce(msg);
    this._clearServerReview();
    var keys = Object.keys(grammarData);
    var key = keys[Math.floor(Math.random() * keys.length)];
    this.currentTopic = key;
    this.questions = shuffleArray(grammarData[key].questions);
    this.currentIndex = 0;
    this.score = 0;
    this.answered = false;
    var result = document.getElementById('grammarResult');
    if (result) result.style.display = 'none';
    var question = document.getElementById('grammarQuestion');
    if (question) question.style.display = '';
    this.renderQuestion();
    this.updateProgress();
  },

  renderQuestion: function() {
    if (this.currentIndex >= this.questions.length) {
      this.showResults();
      return;
    }
    this.answered = false;
    var q = this.questions[this.currentIndex];
    var textEl = document.getElementById('grammarQuestionText');
    if (textEl) textEl.textContent = q.question;
    var optionsEl = document.getElementById('grammarOptions');
    if (optionsEl) {
      optionsEl.innerHTML = '';
      var self = this;
      q.options.forEach(function(opt, idx) {
        var btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.textContent = opt;
        btn.addEventListener('click', function() { self.checkAnswer(idx); });
        optionsEl.appendChild(btn);
      });
    }
    var feedback = document.getElementById('grammarFeedback');
    if (feedback) {
      feedback.style.display = 'none';
      feedback.textContent = '';
    }
    var nextBtn = document.getElementById('nextGrammar');
    if (nextBtn) nextBtn.style.display = 'none';
  },

  checkAnswer: function(idx) {
    if (this.answered) return;
    this.answered = true;
    var q = this.questions[this.currentIndex];
    if (this._serverSession) {
      this.checkServerAnswer(q, idx);
      return;
    }
    var correct = idx === q.answer;
    if (correct) {
      this.score++;
      state.questionRecords.push({ type: 'grammar', topic: this.currentTopic, correct: true, timestamp: Date.now() });
      addXP(15);
    } else {
      state.questionRecords.push({ type: 'grammar', topic: this.currentTopic, correct: false, timestamp: Date.now() });
      // 错题云备份（本地语法题答错）
      collectWrongNote({ type: 'grammar', question: q.question, userAnswer: q.options[idx], correctAnswer: q.options[q.answer] });
    }
    state.categoryStats.grammar = (state.categoryStats.grammar || 0) + 1;
    if (!state.grammarStats) state.grammarStats = {};
    state.grammarStats[this.currentTopic] = (state.grammarStats[this.currentTopic] || 0) + 1;
    recordStudyDay();
    saveState();
    checkAchievements();
    var optionsEl = document.getElementById('grammarOptions');
    if (optionsEl) {
      var btns = optionsEl.querySelectorAll('.option-btn');
      btns.forEach(function(btn, i) {
        btn.disabled = true;
        if (i === q.answer) btn.classList.add('correct');
        if (i === idx && !correct) btn.classList.add('wrong');
      });
    }
    var feedback = document.getElementById('grammarFeedback');
    if (feedback) {
      feedback.style.display = '';
      feedback.className = 'feedback ' + (correct ? 'correct' : 'wrong');
      feedback.innerHTML = (correct ? 'Correct! ' : 'Wrong. ') + escapeHtml(q.explanation);
    }
    var nextBtn = document.getElementById('nextGrammar');
    if (nextBtn) nextBtn.style.display = '';
  },

  /* 服务器题目：判分延后到交卷，此处仅锁定选项并提示已记录 */
  checkServerAnswer: function(q, idx) {
    q.selected = idx;
    this._serverSession.answers.push({
      questionId: q.serverId,
      selectedAnswer: q.options[idx],
      questionType: q.serverType,
      timeSpent: 0
    });
    var optionsEl = document.getElementById('grammarOptions');
    if (optionsEl) {
      var btns = optionsEl.querySelectorAll('.option-btn');
      btns.forEach(function(btn) { btn.disabled = true; });
    }
    var feedback = document.getElementById('grammarFeedback');
    if (feedback) {
      feedback.style.display = '';
      feedback.className = 'feedback';
      feedback.textContent = '答案已记录，完成全部题目后统一提交评分。';
    }
    var nextBtn = document.getElementById('nextGrammar');
    if (nextBtn) nextBtn.style.display = '';
  },

  next: function() {
    this.currentIndex++;
    this.renderQuestion();
    this.updateProgress();
  },

  updateProgress: function() {
    var fill = document.getElementById('grammarProgressFill');
    var text = document.getElementById('grammarProgressText');
    if (fill) fill.style.width = (this.currentIndex / this.questions.length * 100) + '%';
    if (text) text.textContent = this.currentIndex + ' / ' + this.questions.length;
  },

  showResults: function() {
    if (this._serverSession) {
      this.showServerResults();
      return;
    }
    var question = document.getElementById('grammarQuestion');
    if (question) question.style.display = 'none';
    var result = document.getElementById('grammarResult');
    if (result) result.style.display = '';
    var titleEl = document.getElementById('grammarResultTitle');
    if (titleEl) {
      var pct = Math.round(this.score / this.questions.length * 100);
      titleEl.textContent = pct >= 80 ? 'Excellent!' : pct >= 60 ? 'Good Job!' : 'Keep Practicing!';
    }
    var textEl = document.getElementById('grammarResultText');
    if (textEl) textEl.textContent = 'Score: ' + this.score + ' / ' + this.questions.length;
    showToast('Grammar exercise complete! Score: ' + this.score + '/' + this.questions.length, 'success');
  },

  /* 服务器判分：POST /api/grammar/quiz/:sessionId/submit，成绩映射回现有结果区。
     成功才计入本地记录与 XP（与本地模式一致每题 15 XP）；失败不计分并可重试。 */
  showServerResults: function() {
    var self = this;
    var session = this._serverSession;
    this._serverSession = null;
    var question = document.getElementById('grammarQuestion');
    if (question) question.style.display = 'none';
    var result = document.getElementById('grammarResult');
    if (result) result.style.display = '';
    var titleEl = document.getElementById('grammarResultTitle');
    if (titleEl) titleEl.textContent = '正在评分...';
    var textEl = document.getElementById('grammarResultText');
    if (textEl) textEl.textContent = '正在提交答案，请稍候...';
    var timeSpent = Math.round((Date.now() - session.startedAt) / 1000);
    apiAdapter.submitGrammarQuiz(session.id, { answers: session.answers, timeSpent: timeSpent }).then(function(res) {
      var data = res.ok ? res.data : null;
      if (!data || typeof data.correctCount !== 'number') {
        self.showServerSubmitFailed();
        return;
      }
      var total = self.questions.length;
      self.score = data.correctCount;
      var resultMap = {};
      (data.results || []).forEach(function(r) { if (r) resultMap[r.questionId] = r; });
      self.questions.forEach(function(q) {
        var r = resultMap[q.serverId];
        state.questionRecords.push({ type: 'grammar', topic: self.currentTopic, correct: !!(r && r.isCorrect), timestamp: Date.now() });
        if (r && !r.isCorrect) {
          // 错题云备份（服务器语法题判错；正确答案以判分接口返回为准）
          collectWrongNote({
            type: 'grammar',
            question: q.question,
            userAnswer: q.selected >= 0 ? q.options[q.selected] : '',
            correctAnswer: r.correctAnswer != null ? String(r.correctAnswer) : ''
          });
        }
      });
      state.categoryStats.grammar = (state.categoryStats.grammar || 0) + total;
      if (!state.grammarStats) state.grammarStats = {};
      state.grammarStats[self.currentTopic] = (state.grammarStats[self.currentTopic] || 0) + total;
      addXP(15 * self.score);
      recordStudyDay();
      saveState();
      checkAchievements();
      if (titleEl) {
        var pct = Math.round(self.score / total * 100);
        titleEl.textContent = pct >= 80 ? 'Excellent!' : pct >= 60 ? 'Good Job!' : 'Keep Practicing!';
      }
      if (textEl) textEl.textContent = 'Score: ' + self.score + ' / ' + total;
      self.renderServerReview(resultMap);
      showToast('Grammar exercise complete! Score: ' + self.score + '/' + total, 'success');
    }).catch(function() {
      self.showServerSubmitFailed();
    });
  },

  showServerSubmitFailed: function() {
    var titleEl = document.getElementById('grammarResultTitle');
    if (titleEl) titleEl.textContent = '提交失败';
    var textEl = document.getElementById('grammarResultText');
    if (textEl) textEl.textContent = '答案提交服务器失败，本次成绩未记录，请点击"再来一次"重试。';
    this._toastServerFallbackOnce('成绩提交失败，请检查网络后重试');
  },

  /* 交卷后逐题回顾（服务器仅回正确答案，无解析） */
  renderServerReview: function(resultMap) {
    var result = document.getElementById('grammarResult');
    if (!result) return;
    this._clearServerReview();
    var box = document.createElement('div');
    box.id = 'grammarServerReview';
    box.style.marginTop = '12px';
    this.questions.forEach(function(q, i) {
      var r = resultMap[q.serverId];
      var row = document.createElement('div');
      row.className = 'feedback ' + (r && r.isCorrect ? 'correct' : 'wrong');
      row.style.textAlign = 'left';
      row.innerHTML = (i + 1) + '. ' + escapeHtml(q.question) + '<br>你的答案: ' +
        escapeHtml(q.selected >= 0 ? String(q.options[q.selected]) : '-') +
        '｜正确答案: ' + escapeHtml(r && r.correctAnswer != null ? String(r.correctAnswer) : '-');
      box.appendChild(row);
    });
    result.appendChild(box);
  },

  _clearServerReview: function() {
    var old = document.getElementById('grammarServerReview');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  },

  retry: function() {
    this.start();
  }
};

var readingModule = {
  currentLevel: 'easy',
  currentPassage: null,
  answers: [],

  init: function() {
    var self = this;
    var levelEl = document.getElementById('readingLevel');
    if (levelEl) levelEl.addEventListener('change', function() { self.currentLevel = this.value; });
    var startBtn = document.getElementById('startReading');
    if (startBtn) startBtn.addEventListener('click', function() { self.start(); });
    var submitBtn = document.getElementById('submitReading');
    if (submitBtn) submitBtn.addEventListener('click', function() { self.submit(); });
  },

  start: function() {
    var levelEl = document.getElementById('readingLevel');
    this.currentLevel = levelEl ? levelEl.value : 'easy';
    var passages = readingData[this.currentLevel] || readingData.easy;
    var idx = Math.floor(Math.random() * passages.length);
    this.currentPassage = passages[idx];
    this.answers = [];
    var content = document.getElementById('readingContent');
    if (content) content.style.display = '';
    var result = document.getElementById('readingResult');
    if (result) result.classList.remove('show');
    var passageEl = document.getElementById('readingPassage');
    if (passageEl) passageEl.textContent = this.currentPassage.passage;
    var questionsEl = document.getElementById('readingQuestions');
    if (questionsEl) {
      questionsEl.innerHTML = '';
      var self = this;
      this.currentPassage.questions.forEach(function(q, i) {
        var div = document.createElement('div');
        div.className = 'reading-question';
        var p = document.createElement('p');
        p.textContent = (i + 1) + '. ' + q.question;
        div.appendChild(p);
        q.options.forEach(function(opt, j) {
          var label = document.createElement('label');
          label.className = 'radio-label';
          var radio = document.createElement('input');
          radio.type = 'radio';
          radio.name = 'reading_q_' + i;
          radio.value = j;
          label.appendChild(radio);
          label.appendChild(document.createTextNode(' ' + opt));
          div.appendChild(label);
        });
        questionsEl.appendChild(div);
      });
    }
  },

  submit: function() {
    if (!this.currentPassage) return;
    var score = 0;
    var total = this.currentPassage.questions.length;
    this.currentPassage.questions.forEach(function(q, i) {
      var radios = document.querySelectorAll('input[name="reading_q_' + i + '"]');
      var selected = -1;
      radios.forEach(function(r) { if (r.checked) selected = parseInt(r.value); });
      if (selected === q.answer) score++;
    });
    state.questionRecords.push({
      type: 'reading',
      level: this.currentLevel,
      correct: score === total,
      score: score,
      total: total,
      perfect: score === total,
      timestamp: Date.now()
    });
    state.categoryStats.reading = (state.categoryStats.reading || 0) + 1;
    addXP(score * 10);
    recordStudyDay();
    saveState();
    checkAchievements();
    var result = document.getElementById('readingResult');
    if (result) {
      result.classList.add('show');
      var pct = Math.round(score / total * 100);
      result.innerHTML = '<h3>' + (pct >= 80 ? 'Excellent!' : pct >= 60 ? 'Good Job!' : 'Keep Practicing!') + '</h3><p>Score: ' + score + ' / ' + total + ' (' + pct + '%)</p>';
    }
    showToast('Reading exercise complete! Score: ' + score + '/' + total, 'success');
  }
};

var listeningModule = {
  currentIndex: 0,
  playCount: 0,
  maxPlays: 3,
  sentence: null,
  speed: 1,
  totalCorrect: 0,
  totalQuestions: 5,
  questions: [],

  init: function() {
    var self = this;
    var speedEl = document.getElementById('listeningSpeed');
    if (speedEl) speedEl.addEventListener('change', function() { self.speed = parseFloat(this.value); });
    var startBtn = document.getElementById('startListening');
    if (startBtn) startBtn.addEventListener('click', function() { self.start(); });
    var playBtn = document.getElementById('playSentence');
    if (playBtn) playBtn.addEventListener('click', function() { self.playSentence(); });
    var checkBtn = document.getElementById('checkListening');
    if (checkBtn) checkBtn.addEventListener('click', function() { self.check(); });
    var nextBtn = document.getElementById('nextListening');
    if (nextBtn) nextBtn.addEventListener('click', function() { self.next(); });
    var retryBtn = document.getElementById('retryListening');
    if (retryBtn) retryBtn.addEventListener('click', function() { self.retry(); });
  },

  start: function() {
    var speedEl = document.getElementById('listeningSpeed');
    this.speed = speedEl ? parseFloat(speedEl.value) : 1;
    this.questions = shuffleArray(listeningData).slice(0, this.totalQuestions);
    this.currentIndex = 0;
    this.totalCorrect = 0;
    var exercise = document.getElementById('listeningExercise');
    if (exercise) exercise.style.display = '';
    var result = document.getElementById('listeningResult');
    if (result) result.style.display = 'none';
    this.renderQuestion();
    this.updateProgress();
  },

  renderQuestion: function() {
    if (this.currentIndex >= this.questions.length) {
      this.showResults();
      return;
    }
    this.sentence = this.questions[this.currentIndex];
    this.playCount = 0;
    this.updatePlayCount();
    var input = document.getElementById('listeningInput');
    if (input) {
      input.value = '';
      input.disabled = false;
    }
    var hint = document.getElementById('listeningHint');
    if (hint) hint.textContent = '';
    var feedback = document.getElementById('listeningFeedback');
    if (feedback) {
      feedback.style.display = 'none';
      feedback.textContent = '';
    }
    var nextBtn = document.getElementById('nextListening');
    if (nextBtn) nextBtn.style.display = 'none';
    var checkBtn = document.getElementById('checkListening');
    if (checkBtn) checkBtn.style.display = '';
  },

  playSentence: function() {
    if (this.playCount >= this.maxPlays) {
      showToast('No more plays allowed. Try your best!', 'warning');
      return;
    }
    this.playCount++;
    this.updatePlayCount();
    var rate = this.speed === 'slow' ? 0.7 : this.speed === 'fast' ? 1.3 : 1;
    speak(this.sentence.sentence, null, rate);
  },

  updatePlayCount: function() {
    var playCountEl = document.getElementById('playCount');
    if (playCountEl) {
      playCountEl.textContent = this.playCount + ' / ' + this.maxPlays;
    }
  },

  check: function() {
    var input = document.getElementById('listeningInput');
    if (!input || !input.value.trim()) {
      showToast('Please type what you heard', 'warning');
      return;
    }
    var userInput = input.value.trim();
    var similarity = calculateSimilarity(userInput, this.sentence.sentence);
    var correct = similarity >= 0.8;
    if (correct) this.totalCorrect++;
    var feedback = document.getElementById('listeningFeedback');
    if (feedback) {
      feedback.style.display = '';
      if (correct) {
        feedback.className = 'feedback correct';
        feedback.innerHTML = '<strong>Correct!</strong> (' + Math.round(similarity * 100) + '% match)';
      } else {
        feedback.className = 'feedback wrong';
        feedback.innerHTML = '<strong>Not quite.</strong> (' + Math.round(similarity * 100) + '% match)<br><strong>Answer:</strong> ' + escapeHtml(this.sentence.sentence) + '<br><strong>Meaning:</strong> ' + this.sentence.meaning;
      }
    }
    input.disabled = true;
    var nextBtn = document.getElementById('nextListening');
    if (nextBtn) nextBtn.style.display = '';
    var checkBtn = document.getElementById('checkListening');
    if (checkBtn) checkBtn.style.display = 'none';
    state.questionRecords.push({ type: 'listening', correct: correct, similarity: similarity, timestamp: Date.now() });
    if (!correct) {
      // 错题云备份（听力听写错误）
      collectWrongNote({ type: 'listening', question: this.sentence.sentence, userAnswer: userInput, correctAnswer: this.sentence.sentence });
    }
    state.categoryStats.listening = (state.categoryStats.listening || 0) + 1;
    if (correct) addXP(15);
    recordStudyDay();
    saveState();
    checkAchievements();
  },

  next: function() {
    this.currentIndex++;
    this.renderQuestion();
    this.updateProgress();
  },

  updateProgress: function() {
    var fill = document.getElementById('listeningProgressFill');
    var text = document.getElementById('listeningProgressText');
    if (fill) fill.style.width = (this.currentIndex / this.questions.length * 100) + '%';
    if (text) text.textContent = this.currentIndex + ' / ' + this.questions.length;
  },

  showResults: function() {
    var exercise = document.getElementById('listeningExercise');
    if (exercise) exercise.style.display = 'none';
    var result = document.getElementById('listeningResult');
    if (result) result.style.display = '';
    var titleEl = document.getElementById('listeningResultTitle');
    if (titleEl) {
      var pct = Math.round(this.totalCorrect / this.questions.length * 100);
      titleEl.textContent = pct >= 80 ? 'Excellent!' : pct >= 60 ? 'Good Job!' : 'Keep Practicing!';
    }
    var textEl = document.getElementById('listeningResultText');
    if (textEl) textEl.textContent = 'Score: ' + this.totalCorrect + ' / ' + this.questions.length;
    showToast('Listening exercise complete!', 'success');
  },

  retry: function() {
    this.start();
  }
};

var writingModule = {
  currentPrompt: null,
  _serverTopics: null,      // 服务器写作题缓存（一次拉全量，按级别在前端过滤）
  _serverTopicDetails: {},  // topicId -> 已拉取的题目详情
  _serverFallbackToastShown: false,
  _historyLoaded: false,
  _historyLoading: false,
  _promptLoadedAt: 0,

  /* 服务器优先开关：仅登录（有 token）且非游客模式时启用；游客模式保持纯本地 */
  _serverAvailable: function() {
    return typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn() &&
      typeof authModule !== 'undefined' && !authModule.isGuestMode();
  },

  _toastServerFallbackOnce: function(msg) {
    if (this._serverFallbackToastShown) return;
    this._serverFallbackToastShown = true;
    showToast(msg, 'warning');
  },

  init: function() {
    var self = this;
    var startBtn = document.getElementById('startWriting');
    if (startBtn) startBtn.addEventListener('click', function() { self.start(); });
    var randomBtn = document.getElementById('randomWriting');
    if (randomBtn) randomBtn.addEventListener('click', function() { self.randomPrompt(); });
    var inputEl = document.getElementById('writingInput');
    if (inputEl) inputEl.addEventListener('input', function() { self.updateWordCount(); });
    var submitBtn = document.getElementById('submitWriting');
    if (submitBtn) submitBtn.addEventListener('click', function() { self.submit(); });
    if (this._serverAvailable()) this.renderServerHistory(false);
  },

  start: function() {
    var levelEl = document.getElementById('writingLevel');
    var level = levelEl ? levelEl.value : 'easy';
    this.renderServerHistory(false);
    if (this._serverAvailable()) {
      this.startWithServerTopic(level, false);
      return;
    }
    this.startLocal(level);
  },

  randomPrompt: function() {
    var levelEl = document.getElementById('writingLevel');
    var level = levelEl ? levelEl.value : 'easy';
    this.renderServerHistory(false);
    if (this._serverAvailable()) {
      this.startWithServerTopic(level, true);
      return;
    }
    this.currentPrompt = writingPrompts[Math.floor(Math.random() * writingPrompts.length)];
    this.renderPrompt();
  },

  /* 本地题库选题（原有逻辑原样保留，作为兜底路径） */
  startLocal: function(level) {
    var filtered = writingPrompts.filter(function(p) {
      if (level === 'easy') return p.minWords <= 60;
      if (level === 'medium') return p.minWords > 60 && p.minWords <= 80;
      return p.minWords > 80;
    });
    if (filtered.length === 0) filtered = writingPrompts;
    this.currentPrompt = filtered[0];
    this.renderPrompt();
  },

  /* 服务器优先出题：GET /api/writing/topics 按级别取题（服务器直接支持
     beginner/intermediate/advanced 别名）→ GET /topics/:id 取完整提示语。
     任何一步失败回退本地题库。 */
  startWithServerTopic: function(level, randomPick) {
    var self = this;
    this.renderServerLoading();
    var proceed = function(topics) {
      var pool = self.filterServerTopics(topics, level);
      if (!pool.length) {
        self.startServerFallback(randomPick, '服务器暂无该级别写作题目，已使用本地题库');
        return;
      }
      var topic = randomPick ? pool[Math.floor(Math.random() * pool.length)] : pool[0];
      var cached = self._serverTopicDetails[topic.id];
      if (cached) {
        self.useServerTopic(cached);
        return;
      }
      apiAdapter.getWritingTopic(topic.id).then(function(res) {
        var detail = res.ok ? res.data : null;
        if (!detail || !detail.prompt_text) {
          self.startServerFallback(randomPick, '服务器写作题目加载失败，已使用本地题库');
          return;
        }
        self._serverTopicDetails[topic.id] = detail;
        self.useServerTopic(detail);
      }).catch(function() {
        self.startServerFallback(randomPick, '服务器写作题目加载失败，已使用本地题库');
      });
    };
    if (this._serverTopics) {
      proceed(this._serverTopics);
      return;
    }
    apiAdapter.getWritingTopics().then(function(res) {
      if (res.ok && res.data && res.data.topics) {
        self._serverTopics = res.data.topics;
      }
      proceed(self._serverTopics);
    }).catch(function() {
      proceed(null); // 拉取失败：交由兜底路径回退本地
    });
  },

  /* 级别过滤：下拉框 beginner/intermediate/advanced 对应服务器 CEFR 分组 */
  filterServerTopics: function(topics, level) {
    var list = topics || [];
    var groups = { beginner: ['A1', 'A2'], intermediate: ['B1', 'B2'], advanced: ['C1', 'C2'] };
    if (level && groups[level]) {
      return list.filter(function(t) { return t && t.id && groups[level].indexOf(t.level) !== -1; });
    }
    return list.filter(function(t) { return t && t.id; });
  },

  /* 服务器题目 → 现有渲染契约（prompt/tips/minWords），附加 serverTopicId 供提交用 */
  useServerTopic: function(t) {
    var tips = Array.isArray(t.tips) ? t.tips.join(' ') : (typeof t.tips === 'string' ? t.tips : '');
    this.currentPrompt = {
      prompt: (t.title ? t.title + ' — ' : '') + (t.prompt_text || ''),
      tips: tips || 'Read the prompt carefully and express your ideas clearly.',
      minWords: t.word_limit_min || 50,
      serverTopicId: t.id,
      serverTitle: t.title || ''
    };
    this.renderPrompt();
  },

  renderServerLoading: function() {
    var exercise = document.getElementById('writingExercise');
    if (exercise) exercise.style.display = '';
    var result = document.getElementById('writingResult');
    if (result) result.style.display = 'none';
    var promptText = document.getElementById('writingPromptText');
    if (promptText) promptText.textContent = '正在从服务器加载写作题目...';
    var tips = document.getElementById('writingTips');
    if (tips) tips.textContent = '';
    var input = document.getElementById('writingInput');
    if (input) { input.value = ''; input.disabled = true; }
    this.updateWordCount();
  },

  /* 出题失败回退：start 取首个本地题，randomPrompt 取随机本地题（与本地语义一致） */
  startServerFallback: function(randomPick, msg) {
    this._toastServerFallbackOnce(msg);
    if (randomPick) {
      this.currentPrompt = writingPrompts[Math.floor(Math.random() * writingPrompts.length)];
      this.renderPrompt();
      return;
    }
    var levelEl = document.getElementById('writingLevel');
    this.startLocal(levelEl ? levelEl.value : 'easy');
  },

  renderPrompt: function() {
    if (!this.currentPrompt) return;
    var exercise = document.getElementById('writingExercise');
    if (exercise) exercise.style.display = '';
    var result = document.getElementById('writingResult');
    if (result) result.style.display = 'none';
    var promptText = document.getElementById('writingPromptText');
    if (promptText) promptText.textContent = this.currentPrompt.prompt;
    var tips = document.getElementById('writingTips');
    if (tips) tips.textContent = 'Tips: ' + this.currentPrompt.tips;
    var input = document.getElementById('writingInput');
    if (input) { input.value = ''; input.disabled = false; }
    this._promptLoadedAt = Date.now();
    this.updateWordCount();
  },

  updateWordCount: function() {
    var input = document.getElementById('writingInput');
    var wc = document.getElementById('wordCount');
    if (input && wc) {
      var words = input.value.trim().split(/\s+/).filter(function(w) { return w.length > 0; });
      wc.textContent = words.length;
    }
  },

  submit: function() {
    var input = document.getElementById('writingInput');
    if (!input || !input.value.trim()) {
      showToast('Please write something before submitting', 'warning');
      return;
    }
    var text = input.value.trim();
    var words = text.split(/\s+/).filter(function(w) { return w.length > 0; });
    input.disabled = true;
    state.categoryStats.writing = (state.categoryStats.writing || 0) + 1;
    addXP(25);
    recordStudyDay();
    saveState();
    checkAchievements();
    if (this.canSubmitToServer(text)) {
      this.submitToServer(text, words);
    } else if (state.glmApiKey) {
      this.gradeWithAI(text, words);
    } else {
      this.showLocalResult(text, words);
    }
  },

  /* 服务器优先提交条件：登录非游客 + 当前题目来自服务器题库 + 内容在服务器校验范围内 */
  canSubmitToServer: function(text) {
    return this._serverAvailable() &&
      !!(this.currentPrompt && this.currentPrompt.serverTopicId) &&
      text.length >= 20 && text.length <= 10000;
  },

  /* 登录用户提交：POST /api/writing/submit（服务端重算指标/评估/XP）。
     失败回退原链路（GLM 评分或本地评分），本地 XP/统计已在 submit 中照常累计。 */
  submitToServer: function(text, words) {
    var self = this;
    var prompt = this.currentPrompt;
    var timeSpent = this._promptLoadedAt ? Math.max(0, Math.round((Date.now() - this._promptLoadedAt) / 1000)) : 0;
    var result = document.getElementById('writingResult');
    if (result) result.style.display = '';
    var scoreEl = document.getElementById('writingScore');
    if (scoreEl) scoreEl.textContent = '评分中...';
    var feedbackEl = document.getElementById('writingFeedbackText');
    if (feedbackEl) feedbackEl.textContent = '正在提交到服务器并评分...';
    apiAdapter.submitWriting({
      topicId: prompt.serverTopicId,
      title: prompt.serverTitle || '',
      content: text,
      timeSpent: timeSpent,
      autoEvaluate: true
    }).then(function(res) {
      var data = res.ok ? res.data : null;
      if (!data) {
        self.fallbackAfterServerFail(text, words, res ? res.msg : '');
        return;
      }
      self.showServerResult(data, words);
    }).catch(function() {
      self.fallbackAfterServerFail(text, words, '');
    });
  },

  fallbackAfterServerFail: function(text, words, msg) {
    this._toastServerFallbackOnce('服务器评分失败' + (msg ? '（' + msg + '）' : '') + '，已改用本地评分');
    if (state.glmApiKey) {
      this.gradeWithAI(text, words);
    } else {
      this.showLocalResult(text, words);
    }
  },

  /* 服务器评分结果 → 现有结果区；分数按本地记录形态写入 questionRecords */
  showServerResult: function(data, words) {
    var score = typeof data.score === 'number' ? data.score : (parseInt(data.score, 10) || 0);
    state.questionRecords.push({ type: 'writing', correct: score >= 60, score: score, wordCount: words.length, timestamp: Date.now() });
    saveState();
    var result = document.getElementById('writingResult');
    if (result) result.style.display = '';
    var scoreEl = document.getElementById('writingScore');
    if (scoreEl) scoreEl.textContent = data.score != null ? score + '/100' : '已提交，评分稍后完成';
    var feedbackEl = document.getElementById('writingFeedbackText');
    if (feedbackEl) {
      var html = '<p>Word count: ' + words.length + '</p>';
      var ev = data.evaluation;
      if (ev) {
        if (ev.feedbackSummary) html += '<p>' + escapeHtml(String(ev.feedbackSummary)) + '</p>';
        if (ev.dimensions) {
          html += '<p>语法 ' + (ev.dimensions.grammar != null ? ev.dimensions.grammar : '-') +
            ' · 词汇 ' + (ev.dimensions.vocabulary != null ? ev.dimensions.vocabulary : '-') +
            ' · 内容 ' + (ev.dimensions.content != null ? ev.dimensions.content : '-') +
            ' · 结构 ' + (ev.dimensions.structure != null ? ev.dimensions.structure : '-') + '</p>';
        }
        var df = ev.detailedFeedback;
        if (df) {
          (df.strengths || []).forEach(function(s) { html += '<p>√ ' + escapeHtml(String(s)) + '</p>'; });
          (df.suggestions || []).forEach(function(s) { html += '<p>→ ' + escapeHtml(String(s)) + '</p>'; });
        }
        if (ev.estimatedCEFR) html += '<p>预估等级: ' + escapeHtml(String(ev.estimatedCEFR)) + '</p>';
      } else if (data.message) {
        html += '<p>' + escapeHtml(String(data.message)) + '</p>';
      }
      feedbackEl.innerHTML = html;
    }
    showToast('Writing exercise submitted!', 'success');
    this.renderServerHistory(true);
  },

  /* 写作历史：登录用户展示服务端 /history 记录（最多 10 条，失败静默不展示） */
  renderServerHistory: function(force) {
    var self = this;
    if (!this._serverAvailable()) return;
    if (this._historyLoading || (this._historyLoaded && !force)) return;
    this._historyLoading = true;
    apiAdapter.getWritingHistory(1, 10).then(function(res) {
      self._historyLoading = false;
      var data = res.ok ? res.data : null;
      if (!data || !data.essays || !data.essays.length) return;
      self._historyLoaded = true;
      var page = document.getElementById('page-writing');
      if (!page) return;
      var box = document.getElementById('writingServerHistory');
      if (!box) {
        box = document.createElement('div');
        box.id = 'writingServerHistory';
        box.style.marginTop = '20px';
        page.appendChild(box);
      }
      var html = '<h2>我的写作记录</h2>';
      data.essays.forEach(function(e) {
        var date = e.submitted_at ? String(e.submitted_at).substring(0, 10) : '';
        var scoreText = (e.score != null && e.status === 'evaluated') ? e.score + '/100' : '待评分';
        html += '<div style="padding:8px 0;border-bottom:1px solid var(--border);">' +
          '<strong>' + escapeHtml(e.title || '未命名作文') + '</strong> ' +
          '<span style="color:var(--text-light);font-size:13px;">' + escapeHtml(date) +
          ' · ' + (e.word_count || 0) + ' 词 · ' + escapeHtml(String(scoreText)) + '</span></div>';
      });
      box.innerHTML = html;
    }).catch(function() {
      self._historyLoading = false;
      /* 历史加载失败静默：不影响本地功能 */
    });
  },

  showLocalResult: function(text, words) {
    var score = 70;
    if (this.currentPrompt && words.length >= this.currentPrompt.minWords) score += 10;
    if (words.length >= 80) score += 5;
    score = Math.min(100, score);
    state.questionRecords.push({ type: 'writing', correct: score >= 60, score: score, wordCount: words.length, timestamp: Date.now() });
    saveState();
    var result = document.getElementById('writingResult');
    if (result) result.style.display = '';
    var scoreEl = document.getElementById('writingScore');
    if (scoreEl) scoreEl.textContent = score + '/100';
    var feedbackEl = document.getElementById('writingFeedbackText');
    if (feedbackEl) {
      feedbackEl.innerHTML = '<p>Word count: ' + words.length + '</p><p>Set up your GLM API key in AI Assistant for detailed AI grading.</p>';
    }
    showToast('Writing exercise submitted!', 'success');
  },

  gradeWithAI: function(text, words) {
    var self = this;
    var result = document.getElementById('writingResult');
    if (result) result.style.display = '';
    var scoreEl = document.getElementById('writingScore');
    if (scoreEl) scoreEl.textContent = 'Grading...';
    var feedbackEl = document.getElementById('writingFeedbackText');
    if (feedbackEl) feedbackEl.textContent = 'AI is grading your writing...';
    var prompt = this.currentPrompt ? this.currentPrompt.prompt : 'Free writing';
    callGLM([
      { role: 'system', content: 'You are an English writing teacher. Grade this essay on a scale of 0-100 and provide feedback. Return: SCORE: [number]\\n\\nFEEDBACK: [feedback]. 用中文给出反馈。' },
      { role: 'user', content: 'Prompt: ' + prompt + '\\n\\nEssay:\\n' + text }
    ]).then(function(content) {
      var scoreMatch = content.match(/SCORE:\s*(\d+)/);
      var score = scoreMatch ? parseInt(scoreMatch[1]) : 75;
      if (scoreEl) scoreEl.textContent = score + '/100';
      if (feedbackEl) {
        var fb = content.replace(/SCORE:\s*\d+\n*/, '').replace('FEEDBACK:', '').trim();
        feedbackEl.innerHTML = '<p>' + escapeHtml(fb).replace(/\n/g, '<br>') + '</p>';
      }
    }).catch(function(err) {
      if (scoreEl) scoreEl.textContent = 'Error';
      if (feedbackEl) feedbackEl.textContent = err.message || '评分失败，请检查 API Key。';
    });
  }
};

var matchGame = {
  cards: [],
  flippedCards: [],
  matchedPairs: 0,
  totalPairs: 6,
  moves: 0,
  timer: null,
  seconds: 0,
  currentLevel: 'beginner',
  started: false,

  init: function() {
    var self = this;
    var levelEl = document.getElementById('matchLevel');
    if (levelEl) levelEl.addEventListener('change', function() { self.currentLevel = this.value; });
    var startBtn = document.getElementById('startMatch');
    if (startBtn) startBtn.addEventListener('click', function() { self.start(); });
  },

  start: function() {
    var levelEl = document.getElementById('matchLevel');
    this.currentLevel = levelEl ? levelEl.value : 'beginner';
    var words = shuffleArray(vocabularyData[this.currentLevel] || vocabularyData.beginner).slice(0, this.totalPairs);
    this.cards = [];
    this.flippedCards = [];
    this.matchedPairs = 0;
    this.moves = 0;
    this.seconds = 0;
    this.started = true;
    if (this.timer) clearInterval(this.timer);
    var self = this;
    this.timer = setInterval(function() { self.seconds++; self.updateTimer(); }, 1000);
    words.forEach(function(w) {
      self.cards.push({ type: 'word', text: w.word, pairId: w.word, matched: false });
      self.cards.push({ type: 'meaning', text: w.meaning, pairId: w.word, matched: false });
    });
    this.cards = shuffleArray(this.cards);
    this.renderBoard();
    this.updateStats();
    var result = document.getElementById('matchResult');
    if (result) result.style.display = 'none';
  },

  renderBoard: function() {
    var board = document.getElementById('matchBoard');
    if (!board) return;
    board.innerHTML = '';
    var self = this;
    this.cards.forEach(function(card, idx) {
      var div = document.createElement('div');
      div.className = 'match-card' + (card.matched ? ' matched' : '') + (card.flipped ? ' flipped' : '');
      div.textContent = card.flipped || card.matched ? card.text : '?';
      div.dataset.index = idx;
      if (!card.matched && !card.flipped) {
        div.addEventListener('click', function() { self.flipCard(idx); });
      }
      board.appendChild(div);
    });
  },

  flipCard: function(idx) {
    if (this.flippedCards.length >= 2) return;
    if (this.cards[idx].flipped || this.cards[idx].matched) return;
    this.cards[idx].flipped = true;
    this.flippedCards.push(idx);
    this.renderBoard();
    if (this.flippedCards.length === 2) {
      this.moves++;
      this.updateStats();
      var self = this;
      setTimeout(function() { self.checkMatch(); }, 800);
    }
  },

  checkMatch: function() {
    var idx1 = this.flippedCards[0];
    var idx2 = this.flippedCards[1];
    if (this.cards[idx1].pairId === this.cards[idx2].pairId) {
      this.cards[idx1].matched = true;
      this.cards[idx2].matched = true;
      this.matchedPairs++;
      this.updateStats();
      if (this.matchedPairs === this.totalPairs) {
        this.gameComplete();
      }
    } else {
      this.cards[idx1].flipped = false;
      this.cards[idx2].flipped = false;
    }
    this.flippedCards = [];
    this.renderBoard();
  },

  updateStats: function() {
    var movesEl = document.getElementById('matchMoves');
    var pairsEl = document.getElementById('matchPairs');
    var totalEl = document.getElementById('matchTotalPairs');
    if (movesEl) movesEl.textContent = this.moves;
    if (pairsEl) pairsEl.textContent = this.matchedPairs;
    if (totalEl) totalEl.textContent = this.totalPairs;
  },

  updateTimer: function() {
    var timeEl = document.getElementById('matchTime');
    if (timeEl) {
      var min = Math.floor(this.seconds / 60);
      var sec = this.seconds % 60;
      timeEl.textContent = min + ':' + (sec < 10 ? '0' : '') + sec;
    }
  },

  gameComplete: function() {
    if (this.timer) clearInterval(this.timer);
    if (!state.gamesPlayed) state.gamesPlayed = {};
    state.gamesPlayed.match = true;
    state.categoryStats.games = (state.categoryStats.games || 0) + 1;
    addXP(30);
    recordStudyDay();
    saveState();
    checkAchievements();
    var result = document.getElementById('matchResult');
    if (result) {
      result.style.display = '';
      var titleEl = document.getElementById('matchResultTitle');
      if (titleEl) titleEl.textContent = 'Congratulations!';
      var textEl = document.getElementById('matchResultText');
      if (textEl) textEl.textContent = 'Completed in ' + this.moves + ' moves and ' + this.seconds + ' seconds!';
    }
    showToast('Match game complete!', 'success');
  }
};

var scrambleGame = {
  currentWord: null,
  score: 0,
  questionNum: 0,
  totalQuestions: 10,
  currentLevel: 'beginner',
  answer: '',
  words: [],

  init: function() {
    var self = this;
    var levelEl = document.getElementById('scrambleLevel');
    if (levelEl) levelEl.addEventListener('change', function() { self.currentLevel = this.value; });
    var startBtn = document.getElementById('startScramble');
    if (startBtn) startBtn.addEventListener('click', function() { self.start(); });
    var clearBtn = document.getElementById('scrambleClear');
    if (clearBtn) clearBtn.addEventListener('click', function() { self.clearAnswer(); });
    var checkBtn = document.getElementById('scrambleCheck');
    if (checkBtn) checkBtn.addEventListener('click', function() { self.checkAnswer(); });
    var skipBtn = document.getElementById('scrambleSkip');
    if (skipBtn) skipBtn.addEventListener('click', function() { self.skip(); });
  },

  start: function() {
    var levelEl = document.getElementById('scrambleLevel');
    this.currentLevel = levelEl ? levelEl.value : 'beginner';
    this.words = shuffleArray(vocabularyData[this.currentLevel] || vocabularyData.beginner);
    this.score = 0;
    this.questionNum = 0;
    this.nextWord();
  },

  nextWord: function() {
    if (this.questionNum >= this.totalQuestions) {
      this.showResults();
      return;
    }
    this.currentWord = this.words[this.questionNum % this.words.length];
    this.answer = '';
    var hintEl = document.getElementById('scrambleHint');
    if (hintEl) hintEl.textContent = 'Hint: ' + this.currentWord.meaning;
    var letters = this.currentWord.word.split('');
    letters = shuffleArray(letters);
    var lettersEl = document.getElementById('scrambleLetters');
    if (lettersEl) {
      lettersEl.innerHTML = '';
      var self = this;
      letters.forEach(function(l, i) {
        var btn = document.createElement('button');
        btn.className = 'scramble-letter';
        btn.textContent = l.toUpperCase();
        btn.dataset.index = i;
        btn.addEventListener('click', function() {
          if (this.classList.contains('used')) return;
          self.addLetter(l, this);
        });
        lettersEl.appendChild(btn);
      });
    }
    this.updateDisplay();
    var feedback = document.getElementById('scrambleFeedback');
    if (feedback) { feedback.textContent = ''; feedback.className = ''; }
  },

  addLetter: function(l, btn) {
    if (btn) btn.classList.add('used');
    this.answer += l;
    this.updateDisplay();
  },

  clearAnswer: function() {
    this.answer = '';
    var letters = document.querySelectorAll('#scrambleLetters .scramble-letter');
    letters.forEach(function(btn) { btn.classList.remove('used'); });
    this.updateDisplay();
  },

  updateDisplay: function() {
    var answerEl = document.getElementById('scrambleAnswer');
    if (answerEl) answerEl.textContent = this.answer;
    var scoreEl = document.getElementById('scrambleScore');
    if (scoreEl) scoreEl.textContent = this.score;
    var numEl = document.getElementById('scrambleNum');
    if (numEl) numEl.textContent = (this.questionNum + 1) + '/' + this.totalQuestions;
  },

  checkAnswer: function() {
    if (!this.currentWord) return;
    var correct = this.answer.toLowerCase() === this.currentWord.word.toLowerCase();
    var feedback = document.getElementById('scrambleFeedback');
    if (feedback) {
      if (correct) {
        feedback.textContent = 'Correct!';
        feedback.className = 'feedback correct';
        this.score++;
        addXP(5);
      } else {
        feedback.textContent = 'Wrong! Answer: ' + this.currentWord.word;
        feedback.className = 'feedback wrong';
      }
    }
    this.questionNum++;
    var self = this;
    setTimeout(function() { self.nextWord(); }, 1500);
  },

  skip: function() {
    var feedback = document.getElementById('scrambleFeedback');
    if (feedback) {
      feedback.textContent = 'Skipped. Answer: ' + this.currentWord.word;
      feedback.className = 'feedback wrong';
    }
    this.questionNum++;
    var self = this;
    setTimeout(function() { self.nextWord(); }, 1500);
  },

  showResults: function() {
    showToast('Scramble game complete! Score: ' + this.score + '/' + this.totalQuestions, 'success');
    if (!state.gamesPlayed) state.gamesPlayed = {};
    state.gamesPlayed.scramble = true;
    state.categoryStats.games = (state.categoryStats.games || 0) + 1;
    recordStudyDay();
    saveState();
    checkAchievements();
  }
};

var speedGame = {
  score: 0,
  timeLeft: 30,
  streak: 0,
  timer: null,
  currentWord: null,
  currentLevel: 'beginner',
  words: [],
  wordIdx: 0,

  init: function() {
    var self = this;
    var startBtn = document.getElementById('startSpeed');
    if (startBtn) startBtn.addEventListener('click', function() { self.start(); });
  },

  start: function() {
    this.score = 0;
    this.streak = 0;
    this.timeLeft = 30;
    this.words = shuffleArray(vocabularyData.beginner.concat(vocabularyData.intermediate, vocabularyData.advanced));
    this.wordIdx = 0;
    var result = document.getElementById('speedResult');
    if (result) result.style.display = 'none';
    this.nextWord();
    this.updateDisplay();
    var self = this;
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(function() {
      self.timeLeft--;
      self.updateDisplay();
      if (self.timeLeft <= 0) {
        self.gameComplete();
      }
    }, 1000);
  },

  nextWord: function() {
    this.currentWord = this.words[this.wordIdx % this.words.length];
    this.wordIdx++;
    var wordEl = document.getElementById('speedWord');
    if (wordEl) wordEl.textContent = this.currentWord.word;
    var optionsEl = document.getElementById('speedOptions');
    if (optionsEl) {
      optionsEl.innerHTML = '';
      var options = [this.currentWord.meaning];
      var allWords = vocabularyData.beginner.concat(vocabularyData.intermediate, vocabularyData.advanced);
      while (options.length < 4) {
        var rand = allWords[Math.floor(Math.random() * allWords.length)];
        if (options.indexOf(rand.meaning) === -1) options.push(rand.meaning);
      }
      options = shuffleArray(options);
      var self = this;
      var correctIdx = options.indexOf(this.currentWord.meaning);
      options.forEach(function(opt, i) {
        var btn = document.createElement('button');
        btn.className = 'speed-option';
        btn.textContent = opt;
        btn.addEventListener('click', function() { self.selectAnswer(i === correctIdx); });
        optionsEl.appendChild(btn);
      });
    }
  },

  selectAnswer: function(correct) {
    if (correct) {
      this.score++;
      this.streak++;
    } else {
      this.streak = 0;
    }
    this.updateDisplay();
    this.nextWord();
  },

  updateDisplay: function() {
    var scoreEl = document.getElementById('speedScore');
    var timeEl = document.getElementById('speedTime');
    var streakEl = document.getElementById('speedStreak');
    if (scoreEl) scoreEl.textContent = this.score;
    if (timeEl) timeEl.textContent = this.timeLeft + 's';
    if (streakEl) streakEl.textContent = this.streak;
  },

  gameComplete: function() {
    if (this.timer) clearInterval(this.timer);
    var result = document.getElementById('speedResult');
    if (result) {
      result.style.display = '';
      var titleEl = document.getElementById('speedResultTitle');
      if (titleEl) titleEl.textContent = 'Time\'s Up!';
      var textEl = document.getElementById('speedResultText');
      if (textEl) textEl.textContent = 'You got ' + this.score + ' correct answers!';
    }
    if (!state.gamesPlayed) state.gamesPlayed = {};
    state.gamesPlayed.speed = true;
    state.categoryStats.games = (state.categoryStats.games || 0) + 1;
    addXP(this.score * 3);
    recordStudyDay();
    saveState();
    checkAchievements();
    showToast('Speed game complete! Score: ' + this.score, 'success');
  }
};

var dailyChallenge = {
  questions: [],
  currentIdx: 0,
  score: 0,
  timer: null,
  timeLeft: 300,

  init: function() {
    var self = this;
    var startBtn = document.getElementById('startChallenge');
    if (startBtn) startBtn.addEventListener('click', function() { self.start(); });
    var bestEl = document.getElementById('challengeBestScore');
    if (bestEl) bestEl.textContent = state.challengeBest >= 0 ? state.challengeBest : '--';
  },

  start: function() {
    var today = beijingDateOfTs(Date.now()); // 北京日界（UTC+8），与周报/统计口径一致
    if (state.challengeLastDate === today) {
      showToast('You already did today\'s challenge!', 'warning');
      return;
    }
    this.questions = shuffleArray(dailyChallengePool).slice(0, 10);
    this.currentIdx = 0;
    this.score = 0;
    this.timeLeft = 300;
    var intro = document.getElementById('challengeIntro');
    if (intro) intro.style.display = 'none';
    var active = document.getElementById('challengeActive');
    if (active) active.style.display = '';
    var result = document.getElementById('challengeResult');
    if (result) result.style.display = 'none';
    this.renderQuestion();
    var self = this;
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(function() {
      self.timeLeft--;
      self.updateTimer();
      if (self.timeLeft <= 0) self.complete();
    }, 1000);
  },

  renderQuestion: function() {
    if (this.currentIdx >= this.questions.length) {
      this.complete();
      return;
    }
    var q = this.questions[this.currentIdx];
    var area = document.getElementById('challengeQuestionArea');
    if (!area) return;
    area.innerHTML = '<p class="challenge-q">' + escapeHtml(q.question) + '</p>';
    var self = this;
    q.options.forEach(function(opt, i) {
      var btn = document.createElement('button');
      btn.className = 'option-btn';
      btn.textContent = opt;
      btn.addEventListener('click', function() { self.answer(i); });
      area.appendChild(btn);
    });
    var qNum = document.getElementById('challengeQNum');
    if (qNum) qNum.textContent = (this.currentIdx + 1) + '/10';
    var fill = document.getElementById('challengeProgressFill');
    if (fill) fill.style.width = ((this.currentIdx) / 10 * 100) + '%';
  },

  answer: function(idx) {
    var q = this.questions[this.currentIdx];
    if (idx === q.answer) this.score++;
    this.currentIdx++;
    this.renderQuestion();
  },

  updateTimer: function() {
    var timerEl = document.getElementById('challengeTimer');
    if (timerEl) {
      var min = Math.floor(this.timeLeft / 60);
      var sec = this.timeLeft % 60;
      timerEl.textContent = min + ':' + (sec < 10 ? '0' : '') + sec;
    }
  },

  complete: function() {
    if (this.timer) clearInterval(this.timer);
    var today = beijingDateOfTs(Date.now()); // 北京日界（UTC+8），与周报/统计口径一致
    state.challengeLastDate = today;
    if (this.score > state.challengeBest) state.challengeBest = this.score;
    addXP(this.score * 10);
    recordStudyDay();
    saveState();
    checkAchievements();
    var active = document.getElementById('challengeActive');
    if (active) active.style.display = 'none';
    var result = document.getElementById('challengeResult');
    if (result) {
      result.style.display = '';
      var titleEl = document.getElementById('challengeResultTitle');
      if (titleEl) titleEl.textContent = this.score >= 8 ? 'Excellent!' : this.score >= 5 ? 'Good Job!' : 'Keep Practicing!';
      var textEl = document.getElementById('challengeResultText');
      if (textEl) textEl.textContent = 'Score: ' + this.score + '/10';
      var detailsEl = document.getElementById('challengeResultDetails');
      if (detailsEl) detailsEl.textContent = 'Best score: ' + state.challengeBest + '/10';
    }
    showToast('Daily challenge complete! Score: ' + this.score + '/10', 'success');
  }
};

var levelTest = {
  questions: [],
  currentIdx: 0,
  answers: [],
  sectionScores: {},

  init: function() {
    var self = this;
    var startBtn = document.getElementById('startTest');
    if (startBtn) startBtn.addEventListener('click', function() { self.start(); });
    var nextBtn = document.getElementById('testNext');
    if (nextBtn) nextBtn.addEventListener('click', function() { self.next(); });
    var previousBtn = document.getElementById('testPrevious');
    if (previousBtn) previousBtn.addEventListener('click', function() { self.previous(); });
    var retakeBtn = document.getElementById('retakeTest');
    if (retakeBtn) retakeBtn.addEventListener('click', function() { self.retake(); });
    var previousLevelEl = document.getElementById('testPreviousLevel');
    if (previousLevelEl && state.testLevel) previousLevelEl.textContent = state.testLevel;
  },

  start: function() {
    this.questions = shuffleArray(levelTestData);
    this.currentIdx = 0;
    this.answers = new Array(this.questions.length).fill(-1);
    this.sectionScores = {};
    var intro = document.getElementById('testIntro');
    if (intro) intro.style.display = 'none';
    var active = document.getElementById('testActive');
    if (active) active.style.display = '';
    var result = document.getElementById('testResult');
    if (result) result.style.display = 'none';
    this.renderQuestion();
  },

  renderQuestion: function() {
    var q = this.questions[this.currentIdx];
    var sectionEl = document.getElementById('testSectionLabel');
    if (sectionEl) sectionEl.textContent = q.section;
    var qNum = document.getElementById('testQNum');
    if (qNum) qNum.textContent = this.currentIdx + 1;
    var qTotal = document.getElementById('testQTotal');
    if (qTotal) qTotal.textContent = this.questions.length;
    var fill = document.getElementById('testProgressFill');
    if (fill) fill.style.width = ((this.currentIdx + 1) / this.questions.length * 100) + '%';
    var area = document.getElementById('testQuestionArea');
    if (!area) return;
    area.innerHTML = '<p class="test-q">' + escapeHtml(q.question) + '</p>';
    var self = this;
    q.options.forEach(function(opt, i) {
      var label = document.createElement('label');
      label.className = 'radio-label';
      var radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'test_q';
      radio.value = i;
      if (self.answers[self.currentIdx] === i) radio.checked = true;
      radio.addEventListener('change', function() { self.answers[self.currentIdx] = i; });
      label.appendChild(radio);
      label.appendChild(document.createTextNode(' ' + opt));
      area.appendChild(label);
    });
  },

  next: function() {
    if (this.answers[this.currentIdx] === -1) {
      showToast('Please select an answer', 'warning');
      return;
    }
    if (this.currentIdx < this.questions.length - 1) {
      this.currentIdx++;
      this.renderQuestion();
    } else {
      this.showResults();
    }
  },

  previous: function() {
    if (this.currentIdx > 0) {
      this.currentIdx--;
      this.renderQuestion();
    }
  },

  showResults: function() {
    var score = 0;
    var self = this;
    this.questions.forEach(function(q, i) {
      if (self.answers[i] === q.answer) {
        score++;
        self.sectionScores[q.section] = (self.sectionScores[q.section] || 0) + 1;
      }
      if (!self.sectionScores[q.section]) self.sectionScores[q.section] = 0;
    });
    var pct = score / this.questions.length;
    var level;
    if (pct >= 0.9) level = 'C2';
    else if (pct >= 0.8) level = 'C1';
    else if (pct >= 0.7) level = 'B2';
    else if (pct >= 0.55) level = 'B1';
    else if (pct >= 0.4) level = 'A2';
    else level = 'A1';
    state.testLevel = level;
    state.testScores = this.sectionScores;
    addXP(50);
    recordStudyDay();
    saveState();
    checkAchievements();
    var active = document.getElementById('testActive');
    if (active) active.style.display = 'none';
    var result = document.getElementById('testResult');
    if (result) {
      result.style.display = '';
      var badge = document.getElementById('testLevelBadge');
      if (badge) badge.textContent = level;
      var title = document.getElementById('testResultTitle');
      if (title) title.textContent = '你的英语水平：' + level;
      var scores = document.getElementById('testScores');
      if (scores) {
        scores.innerHTML = '<p>Score: ' + score + '/' + this.questions.length + '</p>';
        Object.keys(this.sectionScores).forEach(function(sec) {
          scores.innerHTML += '<p>' + sec + ': ' + self.sectionScores[sec] + '/' + self.questions.filter(function(q) { return q.section === sec; }).length + '</p>';
        });
      }
      var rec = document.getElementById('testRecommendation');
      if (rec) {
        // 推荐语中文化 + 具体可执行（对齐中文 UI 约定）
        if (level.startsWith('A')) rec.textContent = '建议先夯实基础：从「初级 (A1-A2)」单词卡片和基础语法练起，每天 15 分钟。';
        else if (level.startsWith('B')) rec.textContent = '建议主攻理解：多做分级阅读和听力练习，积累中级词汇，配合语法专项巩固。';
        else rec.textContent = '建议进阶输出：以写作批改和口语情景对话为主，阅读高级文章扩充高级词汇。';
      }
      renderTestActions(level);
    }
    showToast('Level test complete! Your level: ' + level, 'success');
  },

  retake: function() {
    this.start();
  }
};

/* 测评→个性化联动（用户价值 2026-11）：测完水平给出三步引导——
 * ①按水平背单词（级别预设经 leVocabLevelPreset 传给词汇页）
 * ②一键生成 30 天词汇冲刺计划（复用计划页模板创建流）
 * ③按级别推荐练习模块（A→词汇 / B→阅读 / C→写作） */
function renderTestActions(level) {
  var box = document.getElementById('testActionButtons');
  if (!box) return;
  box.innerHTML = '';

  var bucket = level.charAt(0) === 'A' ? 'beginner' : (level.charAt(0) === 'B' ? 'intermediate' : 'advanced');
  var levelCn = { A: '初级', B: '中级', C: '高级' }[level.charAt(0)] || '';

  function makeBtn(text, primary, onClick) {
    var b = document.createElement('button');
    b.className = primary ? 'btn btn-primary' : 'btn btn-secondary';
    b.textContent = text;
    b.addEventListener('click', onClick);
    return b;
  }

  box.appendChild(makeBtn('📚 按 ' + levelCn + '水平背单词', true, function() {
    try { localStorage.setItem('leVocabLevelPreset', bucket); } catch (e) {}
    // 同会话即时生效：init 只在登录/刷新时跑，navigateTo 不触发——这里直接同步
    var levelEl = document.getElementById('vocabLevel');
    if (levelEl) levelEl.value = bucket;
    vocabModule.currentLevel = bucket;
    navigateTo('page-vocabulary');
  }));

  box.appendChild(makeBtn('🎯 生成 30 天词汇冲刺计划', false, function() {
    navigateTo('page-studyplan');
    // 计划页渲染后创建（复用其模板流：登录直接建，游客走本地展示）
    setTimeout(function() { createPlanFromTemplate('vocab_30'); }, 300);
  }));

  var recPage = level.charAt(0) === 'A' ? 'page-vocabulary' : (level.charAt(0) === 'B' ? 'page-reading' : 'page-writing');
  var recCn = level.charAt(0) === 'A' ? '单词学习' : (level.charAt(0) === 'B' ? '阅读理解' : '写作练习');
  box.appendChild(makeBtn('✏️ 推荐练习：' + recCn, false, function() {
    navigateTo(recPage);
  }));
}

function initRefSubTabs() {
  document.querySelectorAll('.ref-sub-tab').forEach(function(tab) {
    tab.addEventListener('click', function() {
      document.querySelectorAll('.ref-sub-tab').forEach(function(t) { t.classList.remove('active'); });
      tab.classList.add('active');
      document.querySelectorAll('.ref-panel').forEach(function(p) { p.classList.remove('active'); });
      var panel = document.getElementById('refpanel-' + tab.getAttribute('data-reftab'));
      if (panel) panel.classList.add('active');
    });
  });
  var irrSearch = document.getElementById('irregularSearch');
  if (irrSearch) irrSearch.addEventListener('input', debounce(function() { renderIrregularVerbs(irrSearch.value); }, 300));
  var phrSearch = document.getElementById('phrasalSearch');
  if (phrSearch) phrSearch.addEventListener('input', debounce(function() { renderPhrasalVerbs(phrSearch.value); }, 300));
  var idiomSearch = document.getElementById('idiomSearch');
  if (idiomSearch) idiomSearch.addEventListener('input', debounce(function() { renderIdioms(idiomSearch.value); }, 300));
}

function renderIrregularVerbs(filter) {
  var body = document.getElementById('irregularBody');
  if (!body) return;
  body.innerHTML = '';
  var f = (filter || '').toLowerCase();
  irregularVerbs.forEach(function(v) {
    if (f && v.base.toLowerCase().indexOf(f) === -1 && v.past.toLowerCase().indexOf(f) === -1 && v.meaning.indexOf(f) === -1) return;
    var tr = document.createElement('tr');
    tr.innerHTML = '<td>' + escapeHtml(v.base) + '</td><td>' + escapeHtml(v.past) + '</td><td>' + escapeHtml(v.participle) + '</td><td>' + escapeHtml(v.meaning) + '</td>';
    body.appendChild(tr);
  });
}

function renderPhrasalVerbs(filter) {
  var grid = document.getElementById('phrasalGrid');
  if (!grid) return;
  grid.innerHTML = '';
  var f = (filter || '').toLowerCase();
  phrasalVerbsData.forEach(function(p) {
    if (f && p.phrase.toLowerCase().indexOf(f) === -1 && p.meaning.toLowerCase().indexOf(f) === -1) return;
    var div = document.createElement('div');
    div.className = 'phrasal-card';
    div.innerHTML = '<div class="phrasal-phrase">' + escapeHtml(p.phrase) + '</div>' +
      '<div class="phrasal-meaning">' + escapeHtml(p.meaning) + '</div>' +
      '<div class="phrasal-example">' + escapeHtml(p.example) + '</div>';
    grid.appendChild(div);
  });
}

function renderIdioms(filter) {
  var grid = document.getElementById('idiomGrid');
  if (!grid) return;
  grid.innerHTML = '';
  var f = (filter || '').toLowerCase();
  idiomsData.forEach(function(id) {
    if (f && id.idiom.toLowerCase().indexOf(f) === -1 && id.meaning.toLowerCase().indexOf(f) === -1) return;
    var div = document.createElement('div');
    div.className = 'idiom-card';
    div.innerHTML = '<div class="idiom-phrase">' + escapeHtml(id.idiom) + '</div>' +
      '<div class="idiom-meaning">' + escapeHtml(id.meaning) + '</div>' +
      '<div class="idiom-example">' + escapeHtml(id.example) + '</div>';
    grid.appendChild(div);
  });
}

var grammarRef = {
  init: function() {
    var nav = document.getElementById('refNav');
    if (!nav) return;
    nav.innerHTML = '';
    grammarRefData.forEach(function(section, idx) {
      var btn = document.createElement('button');
      btn.className = 'ref-nav-btn' + (idx === 0 ? ' active' : '');
      btn.textContent = section.title;
      btn.addEventListener('click', function() {
        nav.querySelectorAll('.ref-nav-btn').forEach(function(b) { b.classList.remove('active'); });
        btn.classList.add('active');
        grammarRef.renderSection(idx);
      });
      nav.appendChild(btn);
    });
    this.renderSection(0);
    initRefSubTabs();
    renderIrregularVerbs();
    renderPhrasalVerbs();
    renderIdioms();
  },

  renderSection: function(idx) {
    var content = document.getElementById('referenceContent');
    if (!content) return;
    var section = grammarRefData[idx];
    content.innerHTML = formatMarkdown(section.content);
  }
};

function renderProgress() {
  var correct = state.questionRecords.filter(function(r) { return r.correct; }).length;
  var total = state.questionRecords.length;
  var totalTimeEl = document.getElementById('totalTime');
  if (totalTimeEl) totalTimeEl.textContent = state.studyDays.length + ' days';
  var userLevelEl = document.getElementById('userLevel');
  if (userLevelEl) userLevelEl.textContent = getUserLevel();
  var levelTitleEl = document.getElementById('levelTitle');
  if (levelTitleEl) levelTitleEl.textContent = 'Level ' + state.level;
  renderReviewSection();
  renderWeaknessSection();
  var categoryGrid = document.getElementById('categoryGrid');
  if (categoryGrid) {
    var cats = state.categoryStats || {};
    categoryGrid.innerHTML = '';
    Object.keys(cats).forEach(function(cat) {
      var div = document.createElement('div');
      div.className = 'category-stat';
      div.innerHTML = '<span class="cat-name">' + cat + '</span><span class="cat-count">' + cats[cat] + '</span>';
      categoryGrid.appendChild(div);
    });
  }
  var achievementGrid = document.getElementById('achievementGrid');
  if (achievementGrid) {
    achievementGrid.innerHTML = '';
    achievements.forEach(function(ach) {
      var unlocked = state.achievementUnlocked && state.achievementUnlocked.indexOf(ach.id) !== -1;
      var div = document.createElement('div');
      div.className = 'achievement-card' + (unlocked ? ' unlocked' : '');
      div.innerHTML = '<span class="ach-icon">' + ach.icon + '</span><span class="ach-name">' + ach.name + '</span>';
      div.title = ach.description;
      achievementGrid.appendChild(div);
    });
  }
  var historyGrid = document.getElementById('historyGrid');
  if (historyGrid) {
    historyGrid.innerHTML = '';
    var recent = state.questionRecords.slice(-20).reverse();
    recent.forEach(function(r) {
      var div = document.createElement('div');
      div.className = 'history-item ' + (r.correct ? 'correct' : 'wrong');
      div.textContent = r.type;
      div.title = new Date(r.timestamp).toLocaleString();
      historyGrid.appendChild(div);
    });
  }
  renderCharts(correct, total);
}

function renderReviewSection() {
  var grid = document.getElementById('reviewGrid');
  var desc = document.getElementById('reviewDesc');
  if (!grid) return;
  grid.innerHTML = '';
  var toReview = SpacedRepetition.getWordsToReview();
  if (toReview.length === 0) {
    if (desc) desc.textContent = '暂无需要复习的单词。继续学习以添加更多单词到复习队列！';
    grid.innerHTML = '<p class="review-empty">所有单词都已掌握，做得好！</p>';
    return;
  }
  if (desc) desc.textContent = '根据间隔重复算法，以下 ' + toReview.length + ' 个单词需要复习：';
  toReview.forEach(function(item) {
    var div = document.createElement('div');
    div.className = 'review-card';
    var strengthClass = item.strength < 30 ? 'strength-weak' : item.strength < 60 ? 'strength-medium' : 'strength-strong';
    div.innerHTML = '<div class="review-word">' + escapeHtml(item.word) + '</div>' +
      '<div class="review-strength ' + strengthClass + '">掌握度: ' + item.strength + '%</div>' +
      '<div class="review-days">' + item.daysSince + ' 天未复习</div>';
    grid.appendChild(div);
  });
}

function renderWeaknessSection() {
  var container = document.getElementById('weaknessContent');
  if (!container) return;
  container.innerHTML = '';
  var analysis = WeaknessTracker.getDetailedAnalysis();
  var html = '<div class="weakness-overview"><p>综合正确率: <strong>' + analysis.overallAccuracy + '%</strong></p>';
  html += '<p>建议重点: <strong>' + escapeHtml(analysis.recommendedFocus) + '</strong></p></div>';
  if (analysis.grammarWeaknesses.length > 0) {
    html += '<div class="weakness-group"><h3>📝 语法薄弱项</h3>';
    analysis.grammarWeaknesses.forEach(function(w) {
      html += '<div class="weakness-item"><span class="weakness-topic">' + escapeHtml(w.topic) + '</span>' +
        '<span class="weakness-rate">正确率 ' + w.rate + '% (' + w.total + ' 题)</span></div>';
    });
    html += '</div>';
  }
  if (typeof analysis.listeningAnalysis === 'object' && analysis.listeningAnalysis.totalAttempts > 0) {
    var la = analysis.listeningAnalysis;
    html += '<div class="weakness-group"><h3>🎧 听力分析</h3>';
    html += '<div class="weakness-item"><span>平均相似度: ' + la.avgSimilarity + '%</span><span>尝试次数: ' + la.totalAttempts + '</span></div>';
    if (la.errorPatterns.length > 0) {
      html += '<div class="weakness-item"><span>常见漏词: ' + la.errorPatterns.map(function(p) { return p.join(', '); }).join(' | ') + '</span></div>';
    }
    html += '</div>';
  }
  if (analysis.weakVocabLevels.length > 0) {
    html += '<div class="weakness-group"><h3>📚 词汇薄弱级别</h3>';
    analysis.weakVocabLevels.forEach(function(lv) {
      html += '<div class="weakness-item"><span>' + escapeHtml(lv) + '</span></div>';
    });
    html += '</div>';
  }
  if (analysis.grammarWeaknesses.length === 0 && analysis.weakVocabLevels.length === 0) {
    html += '<p class="review-empty">暂无薄弱项数据，继续练习后会显示分析结果。</p>';
  }
  container.innerHTML = html;
}

function renderCharts(correct, total) {
  var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  var textColor = isDark ? '#e0e0e0' : '#333';
  var gridColor = isDark ? '#444' : '#e0e0e0';
  var barColors = isDark ? ['#66BB6A', '#42A5F5', '#FFA726'] : ['#4CAF50', '#2196F3', '#FF9800'];
  var donutBg = isDark ? '#444' : '#e0e0e0';
  var donutFill = isDark ? '#66BB6A' : '#4CAF50';
  var vocabCanvas = document.getElementById('vocabChart');
  if (vocabCanvas) {
    var ctx = vocabCanvas.getContext('2d');
    ctx.clearRect(0, 0, vocabCanvas.width, vocabCanvas.height);
    var data = state.vocabStats || {};
    var keys = Object.keys(data);
    var maxVal = Math.max.apply(null, keys.map(function(k) { return data[k]; }).concat([1]));
    keys.forEach(function(key, i) {
      var h = (data[key] / maxVal) * 120;
      ctx.fillStyle = barColors[i] || '#999';
      ctx.fillRect(i * 80 + 20, 150 - h, 50, h);
      ctx.fillStyle = textColor;
      ctx.fillText(key, i * 80 + 25, 170);
      ctx.fillText(data[key], i * 80 + 30, 145 - h);
    });
    var label = document.getElementById('vocabChartLabel');
    if (label) label.textContent = 'Vocabulary by Level';
  }
  var accCanvas = document.getElementById('accuracyChart');
  if (accCanvas) {
    var ctx2 = accCanvas.getContext('2d');
    ctx2.clearRect(0, 0, accCanvas.width, accCanvas.height);
    var pct = total > 0 ? Math.round(correct / total * 100) : 0;
    var radius = 60;
    var cx = 80;
    var cy = 80;
    ctx2.beginPath();
    ctx2.arc(cx, cy, radius, 0, 2 * Math.PI);
    ctx2.fillStyle = donutBg;
    ctx2.fill();
    ctx2.beginPath();
    ctx2.moveTo(cx, cy);
    ctx2.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + (pct / 100) * 2 * Math.PI);
    ctx2.fillStyle = donutFill;
    ctx2.fill();
    ctx2.fillStyle = textColor;
    ctx2.font = '20px Arial';
    ctx2.fillText(pct + '%', cx - 20, cy + 7);
    var label2 = document.getElementById('accuracyChartLabel');
    if (label2) label2.textContent = 'Overall Accuracy';
  }
}

function _getApiKey() {
  var raw = state.glmApiKey || '';
  return raw.startsWith('enc:') ? decodeURIComponent(escape(atob(raw.substring(4)))) : raw;
}

/* ===== API 速率限制器 ===== */
var apiRateLimiter = {
  _timestamps: [],
  _maxPerMinute: 10,
  check: function() {
    var now = Date.now();
    this._timestamps = this._timestamps.filter(function(t) { return now - t < 60000; });
    if (this._timestamps.length >= this._maxPerMinute) {
      var wait = Math.ceil((60000 - (now - this._timestamps[0])) / 1000);
      showToast('请求过于频繁，请 ' + wait + ' 秒后再试', 'warning');
      return false;
    }
    this._timestamps.push(now);
    return true;
  }
};

function callGLM(messages) {
  // 游客（无 token）走不了服务端代理（401）——有本地 key 时直接连智谱；
  // 登录且在线走服务端代理（平台免费额度或服务端托管的 key）；离线回退直连
  var loggedIn = typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn();
  if (loggedIn && typeof apiAdapter !== 'undefined' && apiAdapter.isOnline()) {
    return apiAdapter.callGLM(messages).then(function(data) {
      if (data.error) throw new Error(data.error);
      return data.content || '';
    });
  }
  // Guest or offline - direct call with local key
  var apiKey = _getApiKey();
  if (!apiKey) {
    return Promise.reject(new Error(loggedIn ? '请先在 AI 助手页面保存 API Key' : '游客模式下使用 AI 需要先保存 API Key（AI 助手页可获取）'));
  }
  if (!apiRateLimiter.check()) return Promise.reject(new Error('速率限制'));
  return fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
    body: JSON.stringify({ model: 'glm-4-flash', messages: messages })
  }).then(function(res) {
    return res.json().then(function(data) {
      if (data.error) {
        var errMsg = 'API 错误';
        if (data.error.code === '1001' || data.error.code === '1211') errMsg = 'API Key 无效，请检查设置';
        else if (data.error.code === '1301') errMsg = '请求过于频繁，请稍后再试';
        else if (data.error.message) errMsg = data.error.message;
        throw new Error(errMsg);
      }
      return data.choices && data.choices[0] ? data.choices[0].message.content : '';
    });
  });
}

// AI 功能放行判断（平台 key 加固 2026-11）：有本地 key 直接放行；
// 登录且在线时放行（服务端会用平台免费额度或返回明确提示）；
// 游客/离线且无 key 才拦截。
function aiGateCheck() {
  if (state.glmApiKey) return true;
  if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn() && apiAdapter.isOnline()) return true;
  if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn() === false) {
    showToast('游客模式下无法使用 AI 功能，注册登录后即可免费体验', 'warning');
  } else {
    showToast('请先保存 API Key', 'warning');
  }
  return false;
}

var aiModule = {
  _loading: false,
  init: function() {
    var self = this;
    // 对话提示 chips：data 属性 + 事件委托（替代旧内联 onclick，CSP 不再需要 unsafe-hashes）
    document.querySelectorAll('.topic-chip[data-chat-prompt]').forEach(function(chip) {
      chip.addEventListener('click', function() {
        var input = document.getElementById('chatInput');
        if (input) input.value = this.getAttribute('data-chat-prompt');
      });
    });
    var saveKeyBtn = document.getElementById('btnSaveApiKey');
    if (saveKeyBtn) saveKeyBtn.addEventListener('click', function() { self.saveApiKey(); });
    var analyzeBtn = document.getElementById('btnAnalyze');
    if (analyzeBtn) analyzeBtn.addEventListener('click', function() { self.analyze(); });
    var startChatBtn = document.getElementById('btnStartChat');
    if (startChatBtn) startChatBtn.addEventListener('click', function() { self.startChat(); });
    var clearChatBtn = document.getElementById('btnClearChat');
    if (clearChatBtn) clearChatBtn.addEventListener('click', function() { self.clearChat(); });
    var sendChatBtn = document.getElementById('btnSendChat');
    if (sendChatBtn) sendChatBtn.addEventListener('click', function() { self.sendChat(); });
    var chatInput = document.getElementById('chatInput');
    if (chatInput) chatInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') { e.preventDefault(); self.sendChat(); }
    });
    var aiQBtn = document.getElementById('btnAiQuestion');
    if (aiQBtn) aiQBtn.addEventListener('click', function() { self.generateQuestion(); });
    var apiKeyInput = document.getElementById('apiKeyInput');
    if (apiKeyInput) {
      var raw = state.glmApiKey || '';
      apiKeyInput.value = raw.startsWith('enc:') ? decodeURIComponent(escape(atob(raw.substring(4)))) : raw;
    }
    this.refreshAiPlatformHint();
  },

  // 平台 AI 额度提示（用户价值加固 2026-11）：服务端返回 platformAvailable 时，
  // 在 key 卡片上方插入"免费额度"提示条；已有自有 key 的用户提示"将优先使用你的 Key"。
  refreshAiPlatformHint: function() {
    if (typeof apiAdapter === 'undefined' || !apiAdapter.isLoggedIn() || !apiAdapter.isOnline()) return;
    apiAdapter.getApiKeyStatus().then(function(st) {
      if (!st || !st.platformAvailable) return;
      var input = document.getElementById('apiKeyInput');
      if (!input) return;
      var card = input.closest('.card') || input.parentElement;
      if (!card || document.getElementById('platformAiHint')) return;
      var hint = document.createElement('div');
      hint.id = 'platformAiHint';
      hint.style.cssText = 'background:#eef2ff;border:1px solid #c7d2fe;border-radius:8px;padding:10px 14px;margin:10px 0;font-size:13px;color:#4338ca;line-height:1.6;';
      var remain = st.dailyLimit - (st.usedToday || 0);
      hint.textContent = '🎁 平台已提供免费 AI（glm-4-flash）：无需配置即可使用本页全部功能，今日剩余 ' + remain + '/' + st.dailyLimit + ' 次。填写自己的 Key 可不受此限额（将优先使用）。';
      card.parentElement.insertBefore(hint, card);
    }).catch(function() { /* 状态获取失败不影响页面 */ });
  },

  saveApiKey: function() {
    var input = document.getElementById('apiKeyInput');
    if (input && input.value.trim()) {
      state.glmApiKey = 'enc:' + btoa(unescape(encodeURIComponent(input.value.trim())));
      saveState();
      // Also save to server
      if (typeof apiAdapter !== 'undefined' && apiAdapter.isOnline()) {
        apiAdapter.saveApiKey(input.value.trim()).then(function() {
          showToast('API Key 已安全保存到服务器', 'success');
        }).catch(function() {
          showToast('API Key 已保存到本地', 'success');
        });
      } else {
        showToast('API Key 已保存（仅存储在本浏览器中）', 'success');
      }
    } else {
      showToast('请输入 API Key', 'warning');
    }
  },

  analyze: function() {
    if (!aiGateCheck()) return;
    if (this._loading) return;
    this._loading = true;
    var resultEl = document.getElementById('analysisResult');
    var loadingEl = document.getElementById('analysisLoading');
    var contentEl = document.getElementById('analysisContent');
    if (resultEl) resultEl.style.display = '';
    if (loadingEl) loadingEl.style.display = '';
    if (contentEl) contentEl.style.display = 'none';
    var level = getUserLevel();
    var totalQuestions = state.questionRecords.length;
    var correctCount = state.questionRecords.filter(function(r) { return r.correct; }).length;
    var prompt = 'Analyze this English learning profile: Level ' + level + ', Total exercises: ' + totalQuestions + ', Correct: ' + correctCount + ', Streak: ' + state.streak + ' days, XP: ' + state.xp + ', Words learned: ' + state.learnedWords.length + '. Give brief advice in 3-4 sentences.用中文回答。';
    var self = this;
    callGLM([{ role: 'user', content: prompt }]).then(function(content) {
      if (loadingEl) loadingEl.style.display = 'none';
      if (contentEl) { contentEl.style.display = ''; contentEl.innerHTML = escapeHtml(content).replace(/\n/g, '<br>'); }
      self._loading = false;
    }).catch(function(err) {
      if (loadingEl) loadingEl.style.display = 'none';
      if (contentEl) { contentEl.style.display = ''; contentEl.textContent = err.message || '分析失败，请检查 API Key 和网络'; }
      self._loading = false;
    });
  },

  startChat: function() {
    var panel = document.getElementById('chatPanel');
    if (panel) panel.style.display = '';
  },

  clearChat: function() {
    var messages = document.getElementById('chatMessages');
    if (messages) messages.innerHTML = '';
  },

  sendChat: function() {
    var input = document.getElementById('chatInput');
    if (!input || !input.value.trim()) return;
    if (!aiGateCheck()) return;
    var msg = input.value.trim();
    input.value = '';
    var messages = document.getElementById('chatMessages');
    var aiDiv;
    if (messages) {
      var userDiv = document.createElement('div');
      userDiv.className = 'chat-message user';
      userDiv.textContent = msg;
      messages.appendChild(userDiv);
      aiDiv = document.createElement('div');
      aiDiv.className = 'chat-message ai';
      aiDiv.textContent = '思考中...';
      messages.appendChild(aiDiv);
      messages.scrollTop = messages.scrollHeight;
    }
    callGLM([{ role: 'system', content: 'You are a helpful English learning assistant. 用中文回复，但鼓励用户用英语练习。' }, { role: 'user', content: msg }]).then(function(content) {
      if (aiDiv) aiDiv.textContent = content;
      if (messages) messages.scrollTop = messages.scrollHeight;
    }).catch(function(err) {
      if (aiDiv) aiDiv.textContent = err.message || '请求失败，请检查网络和 API Key';
      if (messages) messages.scrollTop = messages.scrollHeight;
    });
  },

  generateQuestion: function() {
    if (!aiGateCheck()) return;
    if (this._loading) { showToast('正在生成中，请稍候...', 'info'); return; }
    this._loading = true;
    var topic = document.getElementById('aiQuestionTopic');
    var diff = document.getElementById('aiQuestionDifficulty');
    var topicVal = topic ? topic.value : 'grammar';
    var diffVal = diff ? diff.value : 'medium';
    var resultEl = document.getElementById('aiQuestionResult');
    var loadingEl = document.getElementById('aiQuestionLoading');
    var contentEl = document.getElementById('aiQuestionContent');
    if (resultEl) resultEl.style.display = '';
    if (loadingEl) loadingEl.style.display = '';
    if (contentEl) contentEl.style.display = 'none';
    var prompt = '请生成一道英语' + topicVal + '题目，难度为' + diffVal + '。\n'
      + '严格以如下 JSON 格式返回（不要加 markdown 代码块标记，直接返回纯 JSON）：\n'
      + '{"question": "题目内容", "options": {"A": "选项A", "B": "选项B", "C": "选项C", "D": "选项D"}, "answer": "正确答案字母(如A)", "explanation": "答案解析（中文）"}';
    var self = this;
    callGLM([{ role: 'user', content: prompt }]).then(function(content) {
      if (loadingEl) loadingEl.style.display = 'none';
      if (contentEl) contentEl.style.display = '';
      self.renderQuestion(content, contentEl);
      self._loading = false;
    }).catch(function(err) {
      if (loadingEl) loadingEl.style.display = 'none';
      if (contentEl) { contentEl.style.display = ''; contentEl.textContent = err.message || '生成题目失败'; }
      self._loading = false;
    });
  },

  renderQuestion: function(content, container) {
    if (!container) return;
    var qData = null;
    try {
      var jsonStr = content.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
      qData = JSON.parse(jsonStr);
    } catch (e) {
      container.innerHTML = '<div class="aiq-fallback">' + escapeHtml(content).replace(/\n/g, '<br>') + '</div>';
      return;
    }
    if (!qData || !qData.question || !qData.options) {
      container.innerHTML = '<div class="aiq-fallback">' + escapeHtml(content).replace(/\n/g, '<br>') + '</div>';
      return;
    }
    var correctAnswer = (qData.answer || '').toUpperCase().charAt(0);
    var html = '<div class="aiq-card">';
    html += '<div class="aiq-question">' + escapeHtml(qData.question) + '</div>';
    html += '<div class="aiq-options">';
    var keys = ['A', 'B', 'C', 'D'];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (qData.options[k]) {
        html += '<button class="aiq-option" data-answer="' + k + '" data-correct="' + correctAnswer + '">'
          + '<span class="aiq-option-letter">' + k + '</span>'
          + '<span class="aiq-option-text">' + escapeHtml(qData.options[k]) + '</span>'
          + '</button>';
      }
    }
    html += '</div>';
    html += '<div class="aiq-feedback" id="aiqFeedback" style="display:none;"></div>';
    html += '<div class="aiq-next-wrap" id="aiqNextWrap" style="display:none;"><button class="btn btn-primary" id="btnAiqNext">📝 下一题</button></div>';
    html += '</div>';
    container.innerHTML = html;

    container.querySelectorAll('.aiq-option').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var selected = this.getAttribute('data-answer');
        var correct = this.getAttribute('data-correct');
        var feedbackEl = document.getElementById('aiqFeedback');
        var options = container.querySelectorAll('.aiq-option');
        var isCorrect = selected === correct;

        options.forEach(function(opt) {
          opt.disabled = true;
          var ans = opt.getAttribute('data-answer');
          if (ans === correct) {
            opt.classList.add('aiq-correct');
          } else if (ans === selected && !isCorrect) {
            opt.classList.add('aiq-wrong');
          }
        });

        if (feedbackEl) {
          feedbackEl.style.display = '';
          if (isCorrect) {
            feedbackEl.className = 'aiq-feedback aiq-feedback-correct';
            feedbackEl.innerHTML = '✅ 回答正确！' + (qData.explanation ? '<br><span class="aiq-explanation">' + escapeHtml(qData.explanation) + '</span>' : '');
          } else {
            feedbackEl.className = 'aiq-feedback aiq-feedback-wrong';
            feedbackEl.innerHTML = '❌ 回答错误，正确答案是 ' + correct + '。' + (qData.explanation ? '<br><span class="aiq-explanation">' + escapeHtml(qData.explanation) + '</span>' : '');
          }
        }

        state.questionRecords.push({ type: 'ai-question', correct: isCorrect, timestamp: Date.now() });
        addXP(isCorrect ? 10 : 2);
        saveState();

        var nextWrap = document.getElementById('aiqNextWrap');
        if (nextWrap) nextWrap.style.display = '';
        var nextBtn = document.getElementById('btnAiqNext');
        if (nextBtn) nextBtn.addEventListener('click', function() {
          aiModule.generateQuestion();
        });
      });
    });
  }
};

var translateModule = {
  _loading: false,
  init: function() {
    var self = this;
    var btnTranslate = document.getElementById('btnTranslate');
    if (btnTranslate) btnTranslate.addEventListener('click', function() { self.analyze(); });
    var btnClear = document.getElementById('btnClearTranslate');
    if (btnClear) btnClear.addEventListener('click', function() { self.clearInput(); });
    var btnPaste = document.getElementById('btnPasteTranslate');
    if (btnPaste) btnPaste.addEventListener('click', function() { self.pasteFromClipboard(); });
    var btnCopy = document.getElementById('btnCopyResult');
    if (btnCopy) btnCopy.addEventListener('click', function() { self.copyResult(); });
    var btnSpeak = document.getElementById('btnSpeakTranslate');
    if (btnSpeak) btnSpeak.addEventListener('click', function() { self.speakOriginal(); });
    var textarea = document.getElementById('translateInput');
    if (textarea) textarea.addEventListener('input', function() { self.updateCharCount(); });
  },

  updateCharCount: function() {
    var input = document.getElementById('translateInput');
    var count = document.getElementById('translateCharCount');
    if (input && count) {
      count.textContent = input.value.length + ' 字符';
    }
  },

  clearInput: function() {
    var input = document.getElementById('translateInput');
    if (input) input.value = '';
    var result = document.getElementById('translateResult');
    if (result) result.style.display = 'none';
    this.updateCharCount();
  },

  pasteFromClipboard: function() {
    var input = document.getElementById('translateInput');
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then(function(text) {
        if (input) input.value = text;
        translateModule.updateCharCount();
        showToast('已粘贴', 'success');
      }).catch(function() {
        showToast('无法读取剪贴板，请手动粘贴 (Ctrl+V)', 'warning');
        if (input) input.focus();
      });
    } else {
      showToast('请手动粘贴 (Ctrl+V)', 'warning');
      if (input) input.focus();
    }
  },

  analyze: function() {
    var input = document.getElementById('translateInput');
    if (!input || !input.value.trim()) {
      showToast('请先输入或粘贴英文文本', 'warning');
      return;
    }
    if (!aiGateCheck()) return;
    if (this._loading) { showToast('正在翻译中，请稍候...', 'info'); return; }
    this._loading = true;
    var text = input.value.trim();
    var resultEl = document.getElementById('translateResult');
    var loadingEl = document.getElementById('translateLoading');
    var contentEl = document.getElementById('translateContent');
    if (resultEl) resultEl.style.display = '';
    if (loadingEl) loadingEl.style.display = '';
    if (contentEl) contentEl.style.display = 'none';

    var prompt = '请对以下英文文本进行全面分析，严格按照以下格式返回（使用 --- 分隔每个部分）：\n\n'
      + '【翻译】\n给出高质量的中文翻译。\n\n'
      + '【场景分析】\n分析这段文本的场景和语境，包括：\n'
      + '1. 使用场景（如商务邮件、日常对话、学术论文、新闻报道、社交媒体、技术文档等）\n'
      + '2. 语气和风格（正式/非正式、友好/严肃等）\n'
      + '3. 目标读者群体\n'
      + '4. 语境中的隐含意思或文化背景\n\n'
      + '【关键短语和词汇】\n列出文本中值得学习的短语和词汇，每个包含：\n'
      + '- 英文原文\n- 中文释义\n- 在当前语境中的具体含义\n\n'
      + '---\n英文文本如下：\n' + text;

    var self = this;
    callGLM([{ role: 'user', content: prompt }]).then(function(content) {
      if (loadingEl) loadingEl.style.display = 'none';
      if (contentEl) contentEl.style.display = '';
      self.renderResult(content);
      self._loading = false;
    }).catch(function(err) {
      if (loadingEl) loadingEl.style.display = 'none';
      self._loading = false;
      if (contentEl) {
        contentEl.style.display = '';
        document.getElementById('translateTranslation').textContent = err.message || '请求失败，请检查 API Key 或网络连接。';
      }
    });
  },

  renderResult: function(content) {
    var parts = content.split('---');
    var translation = '', scene = '', phrases = '';
    if (parts.length >= 3) {
      translation = parts[0].replace(/【翻译】/, '').trim();
      scene = parts[1].replace(/【场景分析】/, '').trim();
      phrases = parts[2].replace(/【关键短语和词汇】/, '').trim();
    } else {
      // fallback: try splitting by section headers
      var tIdx = content.indexOf('【翻译】');
      var sIdx = content.indexOf('【场景分析】');
      var pIdx = content.indexOf('【关键短语和词汇】');
      if (tIdx !== -1 && sIdx !== -1 && pIdx !== -1) {
        translation = content.substring(tIdx + 4, sIdx).trim();
        scene = content.substring(sIdx + 6, pIdx).trim();
        phrases = content.substring(pIdx + 9).trim();
      } else {
        translation = content;
        scene = '无法解析场景分析部分';
        phrases = '';
      }
    }
    this._lastResult = { translation: translation, scene: scene, phrases: phrases };

    var transEl = document.getElementById('translateTranslation');
    var sceneEl = document.getElementById('translateScene');
    var phrasesEl = document.getElementById('translatePhrases');

    if (transEl) transEl.innerHTML = escapeHtml(translation).replace(/\n/g, '<br>');
    if (sceneEl) sceneEl.innerHTML = escapeHtml(scene).replace(/\n/g, '<br>');
    if (phrasesEl) phrasesEl.innerHTML = escapeHtml(phrases).replace(/\n/g, '<br>');
  },

  copyResult: function() {
    if (!this._lastResult) { showToast('没有可复制的结果', 'warning'); return; }
    var text = '【翻译】\n' + this._lastResult.translation
      + '\n\n【场景分析】\n' + this._lastResult.scene
      + '\n\n【关键短语和词汇】\n' + this._lastResult.phrases;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function() {
        showToast('已复制到剪贴板', 'success');
      });
    } else {
      var ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('已复制到剪贴板', 'success');
    }
  },

  speakOriginal: function() {
    var input = document.getElementById('translateInput');
    if (input && input.value.trim()) {
      speak(input.value.trim());
    }
  }
};


/* ===== 完形填空模块 ===== */
var clozeModule = {
  exercises: [],
  currentIndex: 0,
  score: 0,
  total: 0,
  answered: false,

  init: function() {
    var self = this;
    var startBtn = document.getElementById('startCloze');
    if (startBtn) startBtn.addEventListener('click', function() { self.start(); });
    var nextBtn = document.getElementById('clozeNext');
    if (nextBtn) nextBtn.addEventListener('click', function() { self.next(); });
    var retryBtn = document.getElementById('clozeRetry');
    if (retryBtn) retryBtn.addEventListener('click', function() { self.start(); });
  },

  generateExercises: function(level) {
    var words = vocabularyData[level] || vocabularyData.beginner;
    var selected = shuffleArray(words.slice()).slice(0, 5);
    var exercises = [];
    selected.forEach(function(w) {
      var sentence = w.example;
      var wordLower = w.word.toLowerCase();
      var sentenceLower = sentence.toLowerCase();
      var idx = sentenceLower.indexOf(wordLower);
      if (idx === -1) {
        exercises.push({ sentence: sentence, blank: w.word, options: [w.word], meaning: w.meaning });
        return;
      }
      var options = [w.word];
      var pool = words.filter(function(x) { return x.word !== w.word; });
      var shuffled = shuffleArray(pool.slice());
      for (var i = 0; i < Math.min(3, shuffled.length); i++) {
        options.push(shuffled[i].word);
      }
      options = shuffleArray(options);
      var blanked = sentence.substring(0, idx) + '______' + sentence.substring(idx + w.word.length);
      exercises.push({ sentence: blanked, blank: w.word, options: options, meaning: w.meaning });
    });
    return exercises;
  },

  start: function() {
    var levelEl = document.getElementById('clozeLevel');
    var level = levelEl ? levelEl.value : 'intermediate';
    this.exercises = this.generateExercises(level);
    this.currentIndex = 0;
    this.score = 0;
    this.total = this.exercises.length;
    this.answered = false;
    var exerciseEl = document.getElementById('clozeExercise');
    if (exerciseEl) exerciseEl.style.display = '';
    var resultEl = document.getElementById('clozeResult');
    if (resultEl) resultEl.style.display = 'none';
    this.renderExercise();
  },

  renderExercise: function() {
    if (this.currentIndex >= this.total) {
      this.showResults();
      return;
    }
    this.answered = false;
    var ex = this.exercises[this.currentIndex];
    var articleEl = document.getElementById('clozeArticle');
    if (articleEl) articleEl.textContent = ex.sentence;
    var optionsEl = document.getElementById('clozeOptions');
    if (optionsEl) {
      optionsEl.innerHTML = '';
      var self = this;
      ex.options.forEach(function(opt) {
        var btn = document.createElement('button');
        btn.className = 'cloze-option-btn';
        btn.textContent = opt;
        btn.addEventListener('click', function() { self.checkAnswer(opt, btn); });
        optionsEl.appendChild(btn);
      });
    }
    var feedbackEl = document.getElementById('clozeFeedback');
    if (feedbackEl) feedbackEl.style.display = 'none';
    var actionsEl = document.getElementById('clozeActions');
    if (actionsEl) actionsEl.style.display = 'none';
    this.updateProgress();
  },

  checkAnswer: function(answer, btn) {
    if (this.answered) return;
    this.answered = true;
    var ex = this.exercises[this.currentIndex];
    var correct = answer.toLowerCase() === ex.blank.toLowerCase();
    var feedbackEl = document.getElementById('clozeFeedback');
    var optionsEl = document.getElementById('clozeOptions');
    if (correct) {
      this.score++;
      btn.classList.add('correct');
      if (feedbackEl) {
        feedbackEl.style.display = '';
        feedbackEl.className = 'cloze-feedback cloze-correct';
        feedbackEl.textContent = '✓ 正确！(' + ex.blank + ': ' + ex.meaning + ')';
      }
    } else {
      btn.classList.add('wrong');
      var btns = optionsEl.querySelectorAll('.cloze-option-btn');
      btns.forEach(function(b) {
        if (b.textContent.toLowerCase() === ex.blank.toLowerCase()) b.classList.add('correct');
      });
      if (feedbackEl) {
        feedbackEl.style.display = '';
        feedbackEl.className = 'cloze-feedback cloze-wrong';
        feedbackEl.textContent = '✗ 正确答案是: ' + ex.blank + ' (' + ex.meaning + ')';
      }
    }
    var actionsEl = document.getElementById('clozeActions');
    if (actionsEl) actionsEl.style.display = '';
    var nextBtn = document.getElementById('clozeNext');
    if (nextBtn) nextBtn.textContent = this.currentIndex >= this.total - 1 ? '查看结果' : '下一题';
  },

  next: function() {
    this.currentIndex++;
    this.renderExercise();
  },

  updateProgress: function() {
    var currentEl = document.getElementById('clozeCurrent');
    var totalEl = document.getElementById('clozeTotal');
    var scoreEl = document.getElementById('clozeScore');
    var fillEl = document.getElementById('clozeProgressFill');
    if (currentEl) currentEl.textContent = this.currentIndex + 1;
    if (totalEl) totalEl.textContent = this.total;
    if (scoreEl) scoreEl.textContent = this.score;
    if (fillEl) fillEl.style.width = ((this.currentIndex) / this.total * 100) + '%';
  },

  showResults: function() {
    var exerciseEl = document.getElementById('clozeExercise');
    if (exerciseEl) exerciseEl.style.display = 'none';
    var resultEl = document.getElementById('clozeResult');
    if (resultEl) resultEl.style.display = '';
    var scoreEl = document.getElementById('clozeResultScore');
    if (scoreEl) {
      var pct = Math.round(this.score / this.total * 100);
      scoreEl.innerHTML = '<div class="result-big-score">' + this.score + '/' + this.total + '</div>' +
        '<div class="result-pct">' + pct + '% 正确率</div>';
    }
    var detailEl = document.getElementById('clozeResultDetail');
    if (detailEl) {
      var html = '<div class="result-breakdown">';
      this.exercises.forEach(function(ex, i) {
        html += '<div class="result-item"><strong>' + ex.blank + '</strong>: ' + ex.meaning + '</div>';
      });
      html += '</div>';
      detailEl.innerHTML = html;
    }
    addXP(this.score * 5);
    showToast('完形填空完成！得分: ' + this.score + '/' + this.total, 'success');
  }
};

/* ===== 口语练习模块 ===== */
var speakingModule = {
  sentences: [],
  currentIndex: 0,
  score: 0,
  total: 0,
  recognition: null,
  isRecording: false,

  init: function() {
    var self = this;
    var startBtn = document.getElementById('startSpeaking');
    if (startBtn) startBtn.addEventListener('click', function() { self.start(); });
    var playBtn = document.getElementById('speakingPlay');
    if (playBtn) playBtn.addEventListener('click', function() { self.playSentence(); });
    var recordBtn = document.getElementById('speakingRecord');
    if (recordBtn) {
      recordBtn.addEventListener('mousedown', function() { self.startRecording(); });
      recordBtn.addEventListener('mouseup', function() { self.stopRecording(); });
      recordBtn.addEventListener('mouseleave', function() { if (self.isRecording) self.stopRecording(); });
      recordBtn.addEventListener('touchstart', function(e) { e.preventDefault(); self.startRecording(); });
      recordBtn.addEventListener('touchend', function(e) { e.preventDefault(); self.stopRecording(); });
    }
    var skipBtn = document.getElementById('speakingSkip');
    if (skipBtn) skipBtn.addEventListener('click', function() { self.next(); });
    var nextBtn = document.getElementById('speakingNext');
    if (nextBtn) nextBtn.addEventListener('click', function() { self.next(); });
    var retryBtn = document.getElementById('speakingRetry');
    if (retryBtn) retryBtn.addEventListener('click', function() { self.start(); });
    // Init speech recognition
    var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.lang = 'en-US';
      this.recognition.interimResults = false;
      this.recognition.maxAlternatives = 3;
    }
  },

  selectSentences: function(level) {
    var words = vocabularyData[level] || vocabularyData.beginner;
    var selected = shuffleArray(words.slice()).slice(0, 5);
    return selected.map(function(w) {
      return { sentence: w.example, word: w.word, meaning: w.meaning };
    });
  },

  start: function() {
    var levelEl = document.getElementById('speakingLevel');
    var level = levelEl ? levelEl.value : 'intermediate';
    this.sentences = this.selectSentences(level);
    this.currentIndex = 0;
    this.score = 0;
    this.total = this.sentences.length;
    var exerciseEl = document.getElementById('speakingExercise');
    if (exerciseEl) exerciseEl.style.display = '';
    var resultEl = document.getElementById('speakingResult');
    if (resultEl) resultEl.style.display = 'none';
    this.renderSentence();
  },

  renderSentence: function() {
    if (this.currentIndex >= this.total) {
      this.showResults();
      return;
    }
    var s = this.sentences[this.currentIndex];
    var sentenceEl = document.getElementById('speakingSentence');
    if (sentenceEl) sentenceEl.textContent = s.sentence;
    var translationEl = document.getElementById('speakingTranslation');
    if (translationEl) translationEl.textContent = s.meaning + ' (' + s.word + ')';
    var recognitionEl = document.getElementById('speakingRecognition');
    if (recognitionEl) recognitionEl.style.display = 'none';
    var feedbackEl = document.getElementById('speakingFeedback');
    if (feedbackEl) feedbackEl.style.display = 'none';
    var nextBtn = document.getElementById('speakingNext');
    if (nextBtn) nextBtn.style.display = 'none';
    this.updateProgress();
  },

  playSentence: function() {
    var s = this.sentences[this.currentIndex];
    if (s) speak(s.sentence);
  },

  startRecording: function() {
    if (!this.recognition) {
      showToast('你的浏览器不支持语音识别，请使用 Chrome 浏览器', 'warning');
      return;
    }
    this.isRecording = true;
    var recordBtn = document.getElementById('speakingRecord');
    if (recordBtn) {
      recordBtn.classList.add('recording');
      recordBtn.textContent = '🎤 录音中...';
    }
    var self = this;
    this.recognition.onresult = function(event) {
      var results = event.results[0];
      var spoken = results[0].transcript;
      self.evaluatePronunciation(spoken);
    };
    this.recognition.onerror = function(event) {
      self.stopRecording();
      if (event.error !== 'no-speech') {
        showToast('语音识别出错: ' + event.error, 'warning');
      }
    };
    this.recognition.onend = function() {
      self.stopRecording();
    };
    try {
      this.recognition.start();
    } catch (e) {
      showToast('请先点击"听标准发音"再录音', 'warning');
    }
  },

  stopRecording: function() {
    this.isRecording = false;
    if (this.recognition) {
      try { this.recognition.stop(); } catch (e) { /* recognition may not be active */ }
    }
    var recordBtn = document.getElementById('speakingRecord');
    if (recordBtn) {
      recordBtn.classList.remove('recording');
      recordBtn.textContent = '🎤 按住录音';
    }
  },

  evaluatePronunciation: function(spoken) {
    var target = this.sentences[this.currentIndex].sentence.toLowerCase().replace(/[^a-z\s]/g, '');
    var spokenNorm = spoken.toLowerCase().replace(/[^a-z\s]/g, '');
    var targetWords = target.split(/\s+/);
    var spokenWords = spokenNorm.split(/\s+/);
    var correctWords = 0;
    targetWords.forEach(function(w) {
      if (spokenWords.indexOf(w) !== -1) correctWords++;
    });
    var accuracy = Math.round(correctWords / Math.max(targetWords.length, 1) * 100);
    this.score += accuracy;

    var recognitionEl = document.getElementById('speakingRecognition');
    if (recognitionEl) {
      recognitionEl.style.display = '';
      document.getElementById('speakingRecognizedText').textContent = '你说: "' + spoken + '"';
      var accuracyEl = document.getElementById('speakingAccuracy');
      if (accuracyEl) {
        var level = accuracy >= 80 ? 'good' : accuracy >= 50 ? 'fair' : 'poor';
        accuracyEl.className = 'speaking-accuracy accuracy-' + level;
        accuracyEl.textContent = '匹配度: ' + accuracy + '%';
      }
    }

    var feedbackEl = document.getElementById('speakingFeedback');
    if (feedbackEl) {
      feedbackEl.style.display = '';
      if (accuracy >= 80) {
        feedbackEl.className = 'speaking-feedback speak-good';
        feedbackEl.textContent = '✓ 发音很棒！继续保持！';
      } else if (accuracy >= 50) {
        feedbackEl.className = 'speaking-feedback speak-fair';
        feedbackEl.textContent = '△ 还不错，多听几次标准发音再试试';
      } else {
        feedbackEl.className = 'speaking-feedback speak-poor';
        feedbackEl.textContent = '✗ 再听一次标准发音，注意语调和节奏';
      }
    }
    var nextBtn = document.getElementById('speakingNext');
    if (nextBtn) nextBtn.style.display = '';
  },

  next: function() {
    this.currentIndex++;
    this.renderSentence();
  },

  updateProgress: function() {
    var currentEl = document.getElementById('speakingCurrent');
    var totalEl = document.getElementById('speakingTotal');
    var scoreEl = document.getElementById('speakingScore');
    var fillEl = document.getElementById('speakingProgressFill');
    if (currentEl) currentEl.textContent = this.currentIndex + 1;
    if (totalEl) totalEl.textContent = this.total;
    if (scoreEl) scoreEl.textContent = Math.round(this.score);
    if (fillEl) fillEl.style.width = ((this.currentIndex) / this.total * 100) + '%';
  },

  showResults: function() {
    var exerciseEl = document.getElementById('speakingExercise');
    if (exerciseEl) exerciseEl.style.display = 'none';
    var resultEl = document.getElementById('speakingResult');
    if (resultEl) resultEl.style.display = '';
    var avgScore = Math.round(this.score / this.total);
    var scoreEl = document.getElementById('speakingResultScore');
    if (scoreEl) {
      scoreEl.innerHTML = '<div class="result-big-score">' + avgScore + '%</div>' +
        '<div class="result-pct">平均匹配度</div>';
    }
    var detailEl = document.getElementById('speakingResultDetail');
    if (detailEl) {
      var html = '<div class="result-breakdown">';
      this.sentences.forEach(function(s) {
        html += '<div class="result-item"><strong>' + s.word + '</strong>: ' + s.sentence + '</div>';
      });
      html += '</div>';
      detailEl.innerHTML = html;
    }
    addXP(Math.round(avgScore / 10));
    showToast('口语练习完成！平均匹配度: ' + avgScore + '%', 'success');
  }
};

var settingsModule = {
  init: function() {
    var self = this;
    var darkToggle = document.getElementById('darkModeToggle');
    if (darkToggle) {
      darkToggle.checked = state.darkMode;
      darkToggle.addEventListener('change', function() {
        state.darkMode = this.checked;
        document.documentElement.setAttribute('data-theme', state.darkMode ? 'dark' : 'light');
        var tt = document.getElementById('themeToggle');
        if (tt) tt.textContent = state.darkMode ? '☀️' : '🌙';
        saveState();
      });
    }
    var animToggle = document.getElementById('animationToggle');
    if (animToggle) {
      animToggle.checked = state.animationEnabled;
      animToggle.addEventListener('change', function() {
        state.animationEnabled = this.checked;
        saveState();
      });
    }
    var goalSelect = document.getElementById('dailyGoalSelect');
    var goalInput = document.getElementById('dailyWordGoal');
    if (goalSelect) {
      goalSelect.value = state.dailyGoal;
      goalSelect.addEventListener('change', function() {
        state.dailyGoal = parseInt(this.value);
        if (goalInput) goalInput.value = state.dailyGoal;
        saveState();
        updateDailyGoal();
      });
    }
    if (goalInput) {
      goalInput.value = state.dailyGoal;
    }
    var speechRate = document.getElementById('speechRate');
    if (speechRate) {
      speechRate.value = state.speechRate;
      speechRate.addEventListener('change', function() {
        state.speechRate = parseFloat(this.value);
        saveState();
      });
    }
    var speechAccent = document.getElementById('speechAccent');
    if (speechAccent) {
      speechAccent.value = state.speechAccent;
      speechAccent.addEventListener('change', function() {
        state.speechAccent = this.value;
        saveState();
      });
    }
    var exportBtn = document.getElementById('exportData');
    if (exportBtn) exportBtn.addEventListener('click', function() { self.exportData(); });
    var importBtn = document.getElementById('importData');
    if (importBtn) importBtn.addEventListener('click', function() {
      var fileInput = document.getElementById('importFileInput');
      if (fileInput) fileInput.click();
    });
    var fileInput = document.getElementById('importFileInput');
    if (fileInput) fileInput.addEventListener('change', function() { self.importData(this); });
    var resetBtn = document.getElementById('resetData');
    if (resetBtn) resetBtn.addEventListener('click', function() { self.resetData(); });
    var avatarUploadBtn = document.getElementById('avatarUploadBtn');
    if (avatarUploadBtn) {
      if (typeof apiAdapter === 'undefined' || !apiAdapter.isLoggedIn()) {
        // 游客/未登录：隐藏上传入口
        avatarUploadBtn.style.display = 'none';
      } else {
        avatarUploadBtn.addEventListener('click', function() { self.pickAvatarFile(); });
        var avatarUploadInput = document.getElementById('avatarUploadInput');
        if (avatarUploadInput) {
          avatarUploadInput.addEventListener('change', function() { self.onAvatarFileSelected(this); });
        }
      }
    }
  },

  exportData: function() {
    var data = JSON.stringify(state, null, 2);
    var blob = new Blob([data], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'english_learn_data_' + new Date().toISOString().split('T')[0] + '.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Data exported!', 'success');
  },

  importData: function(input) {
    if (!input.files || !input.files[0]) return;
    var reader = new FileReader();
    var self = this;
    reader.onload = function(e) {
      try {
        var data = JSON.parse(e.target.result);
        var requiredKeys = Object.keys(DEFAULT_STATE);
        var matchedKeys = requiredKeys.filter(function(k) { return data.hasOwnProperty(k); });
        if (matchedKeys.length === 0) {
          showToast('导入文件格式不匹配，请检查文件内容', 'danger');
          return;
        }
        var summary = '匹配字段: ' + matchedKeys.length + '/' + requiredKeys.length;
        if (data.questionRecords) summary += '<br>练习记录: ' + data.questionRecords.length + ' 条';
        if (data.learnedWords) summary += '<br>已学单词: ' + (data.learnedWords.length || 0) + ' 个';
        if (data.totalXP) summary += '<br>总 XP: ' + data.totalXP;
        summary += '<br><br><strong>导入将覆盖当前数据（已自动备份）</strong>';
        var backup = JSON.stringify(state);
        showModal('确认导入数据', '<p>' + summary + '</p>', true).then(function(result) {
          if (!result) return;
          try {
            localStorage.setItem(getStateKey() + '_backup', backup);
            matchedKeys.forEach(function(key) {
              state[key] = data[key];
            });
            saveState();
            showToast('数据导入成功！', 'success');
            setTimeout(function() { location.reload(); }, 500);
          } catch (err2) {
            console.error('[Import Error]', err2);
            showToast('导入失败: ' + err2.message, 'danger');
          }
        });
      } catch (err) {
        showToast('文件格式无效，请选择正确的 JSON 文件', 'danger');
      }
    };
    reader.readAsText(input.files[0]);
  },

  resetData: function() {
    showModal('Reset Data', '<p>Are you sure you want to reset all data? This cannot be undone.</p>', true).then(function(result) {
      if (result) {
        localStorage.removeItem(getStateKey());
        location.reload();
      }
    });
  },

  /* ---- 自定义头像上传 ---- */
  AVATAR_TYPES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  AVATAR_MAX_SIZE: 5 * 1024 * 1024,
  _avatarUploading: false,

  pickAvatarFile: function() {
    if (typeof apiAdapter === 'undefined' || !apiAdapter.isLoggedIn()) {
      showToast('登录后可上传头像', 'warning');
      return;
    }
    var input = document.getElementById('avatarUploadInput');
    if (input) {
      input.value = '';
      input.click();
    }
  },

  onAvatarFileSelected: function(input) {
    var self = this;
    if (typeof apiAdapter === 'undefined' || !apiAdapter.isLoggedIn()) {
      showToast('登录后可上传头像', 'warning');
      return;
    }
    if (!input.files || !input.files[0]) return;
    var file = input.files[0];
    if (this.AVATAR_TYPES.indexOf(file.type) === -1) {
      showToast('仅支持 JPG / PNG / WebP / GIF 格式图片', 'warning');
      return;
    }
    if (file.size > this.AVATAR_MAX_SIZE) {
      showToast('图片大小不能超过 5MB，请重新选择', 'warning');
      return;
    }
    var reader = new FileReader();
    reader.onload = function(e) {
      var dataUrl = e.target.result;
      var preview = document.getElementById('avatarUploadPreview');
      if (preview) {
        preview.innerHTML = '';
        var img = document.createElement('img');
        img.src = dataUrl;
        img.alt = '头像预览';
        preview.appendChild(img);
      }
      showModal('上传头像', '<p>确认使用该图片作为头像吗？</p><img src="' + dataUrl + '" alt="头像预览" style="max-width:180px;max-height:180px;border-radius:12px;display:block;margin:0 auto;">', true).then(function(ok) {
        if (ok) {
          self.uploadAvatar(file);
        } else {
          // 取消上传：预览回退
          applyAvatarDisplays();
        }
      });
    };
    reader.onerror = function() {
      showToast('读取图片失败，请重试', 'danger');
    };
    reader.readAsDataURL(file);
  },

  uploadAvatar: function(file) {
    var self = this;
    if (this._avatarUploading) return;
    this._avatarUploading = true;
    var btn = document.getElementById('avatarUploadBtn');
    if (btn) btn.disabled = true;
    var formData = new FormData();
    formData.append('avatar', file);
    var headers = {};
    var token = (typeof apiAdapter !== 'undefined') ? apiAdapter.getToken() : null;
    if (token) headers['Authorization'] = 'Bearer ' + token;
    fetch('/api/upload/avatar', { method: 'POST', headers: headers, body: formData })
      .then(function(res) {
        return res.json().catch(function() { return {}; }).then(function(data) {
          if (!res.ok) throw new Error((data && data.error) || '头像上传失败，请稍后重试');
          return data;
        });
      })
      .then(function(data) {
        if (!data || !data.url) throw new Error('头像上传失败：服务器未返回头像地址');
        // 追加时间戳避免同名文件被浏览器缓存
        state.avatarUrl = data.url + (data.url.indexOf('?') === -1 ? '?t=' + Date.now() : '');
        saveState();
        applyAvatarDisplays();
        showToast('头像上传成功', 'success');
      })
      .catch(function(err) {
        applyAvatarDisplays(); // 失败：预览回退，不打断页面
        showToast((err && err.message) || '头像上传失败，请稍后重试', 'danger');
      })
      .then(function() {
        self._avatarUploading = false;
        if (btn) btn.disabled = false;
      });
  }
};

var SpacedRepetition = {
  intervals: [1, 3, 7, 14, 30, 60],
  getWordStrength: function(word) {
    var records = state.questionRecords.filter(function(r) {
      return r.word === word || r.question === word;
    });
    if (records.length === 0) return 0;
    var recent = records.slice(-5);
    var correct = recent.filter(function(r) { return r.correct; }).length;
    var lastSeen = records[records.length - 1].timestamp;
    var daysSince = (Date.now() - lastSeen) / (1000 * 60 * 60 * 24);
    var baseScore = correct / recent.length;
    var decay = Math.max(0, 1 - daysSince / 30);
    return Math.round(baseScore * decay * 100);
  },
  getWordsToReview: function() {
    var wordMap = {};
    state.questionRecords.forEach(function(r) {
      if (r.word) {
        if (!wordMap[r.word]) wordMap[r.word] = { word: r.word, lastSeen: 0, correct: 0, total: 0 };
        wordMap[r.word].lastSeen = Math.max(wordMap[r.word].lastSeen, r.timestamp);
        wordMap[r.word].total++;
        if (r.correct) wordMap[r.word].correct++;
      }
    });
    var now = Date.now();
    var toReview = [];
    Object.keys(wordMap).forEach(function(w) {
      var info = wordMap[w];
      var strength = info.correct / info.total;
      var daysSince = (now - info.lastSeen) / (1000 * 60 * 60 * 24);
      var intervalIdx = Math.min(Math.floor(strength * SpacedRepetition.intervals.length), SpacedRepetition.intervals.length - 1);
      var shouldReview = daysSince >= SpacedRepetition.intervals[intervalIdx];
      if (shouldReview || strength < 0.6) {
        toReview.push({ word: w, strength: Math.round(strength * 100), daysSince: Math.round(daysSince) });
      }
    });
    toReview.sort(function(a, b) { return a.strength - b.strength; });
    return toReview.slice(0, 20);
  }
};

var WeaknessTracker = {
  getGrammarWeaknesses: function() {
    var topicStats = {};
    state.questionRecords.filter(function(r) { return r.type === 'grammar' && r.topic; }).forEach(function(r) {
      if (!topicStats[r.topic]) topicStats[r.topic] = { correct: 0, total: 0, recentErrors: [] };
      topicStats[r.topic].total++;
      if (r.correct) topicStats[r.topic].correct++;
      else if (topicStats[r.topic].recentErrors.length < 3) {
        topicStats[r.topic].recentErrors.push(r.userAnswer || '(unknown)');
      }
    });
    var weaknesses = [];
    Object.keys(topicStats).forEach(function(topic) {
      var s = topicStats[topic];
      var rate = s.total > 0 ? s.correct / s.total : 0;
      if (rate < 0.7) weaknesses.push({ topic: topic, rate: Math.round(rate * 100), errors: s.recentErrors, total: s.total });
    });
    weaknesses.sort(function(a, b) { return a.rate - b.rate; });
    return weaknesses;
  },
  getListeningWeaknesses: function() {
    var records = state.questionRecords.filter(function(r) { return r.type === 'listening'; });
    if (records.length === 0) return [];
    var recent = records.slice(-10);
    var avgSim = 0;
    recent.forEach(function(r) { avgSim += (r.similarity || 0); });
    avgSim = Math.round(avgSim / recent.length);
    var errorPatterns = [];
    recent.filter(function(r) { return !r.correct; }).forEach(function(r) {
      if (r.userAnswer && r.question) {
        var missing = [];
        r.question.split(' ').forEach(function(w) {
          if (r.userAnswer.toLowerCase().indexOf(w.toLowerCase().replace(/[.,!?]/g, '')) === -1) {
            missing.push(w);
          }
        });
        if (missing.length > 0) errorPatterns.push(missing.slice(0, 3));
      }
    });
    return { avgSimilarity: avgSim, totalAttempts: records.length, errorPatterns: errorPatterns.slice(0, 5) };
  },
  getDetailedAnalysis: function() {
    var grammar = this.getGrammarWeaknesses();
    var listening = this.getListeningWeaknesses();
    var vocabStrength = {};
    state.questionRecords.filter(function(r) { return r.type === 'vocabulary' && r.level; }).forEach(function(r) {
      if (!vocabStrength[r.level]) vocabStrength[r.level] = { correct: 0, total: 0 };
      vocabStrength[r.level].total++;
      if (r.correct) vocabStrength[r.level].correct++;
    });
    var weakVocabLevels = [];
    Object.keys(vocabStrength).forEach(function(lv) {
      var s = vocabStrength[lv];
      if (s.total > 0 && s.correct / s.total < 0.7) weakVocabLevels.push(lv);
    });
    var overallRate = 0;
    var totalQ = state.questionRecords.length;
    var correctQ = state.questionRecords.filter(function(r) { return r.correct; }).length;
    if (totalQ > 0) overallRate = Math.round(correctQ / totalQ * 100);
    return {
      overallAccuracy: overallRate,
      grammarWeaknesses: grammar,
      listeningAnalysis: listening,
      weakVocabLevels: weakVocabLevels,
      recommendedFocus: grammar.length > 0 ? grammar[0].topic : (weakVocabLevels.length > 0 ? 'vocabulary-' + weakVocabLevels[0] : 'advanced-practice')
    };
  }
};

/* ===== 邮件令牌落地（邮箱验证 / 密码重置） =====
 * 邮件链接形态：/verify-email?token=xxx 与 /reset-password?token=xxx，
 * SPA fallback 会落到 index.html，由这里捕获 token 并接管对应流程。
 * 两种链接都只有 token 参数，靠 URL 路径区分类型。token 只存内存变量，
 * 不写 localStorage/sessionStorage。 */
var emailTokenFlow = null;  /* 'verify' | 'reset' | null */
var emailTokenValue = '';

/* 手工解析查询参数（URLSearchParams 不可用时的 ES5 兜底） */
function parseQueryParam(search, name) {
  var raw = search || '';
  if (raw.charAt(0) === '?') raw = raw.slice(1);
  if (!raw) return '';
  var parts = raw.split('&');
  for (var i = 0; i < parts.length; i++) {
    var kv = parts[i].split('=');
    if (decodeURIComponent(kv[0] || '') === name) {
      return decodeURIComponent((kv[1] || '').replace(/\+/g, ' '));
    }
  }
  return '';
}

/* 启动时调用：从 location.search 捕获 token，按 pathname 区分流程，
 * 随即清掉地址栏查询串（防刷新重触发）。返回 'verify' | 'reset' | null。 */
function captureEmailToken() {
  var search = window.location.search;
  var token = '';
  try {
    token = new URLSearchParams(search).get('token') || '';
  } catch (e) {
    token = parseQueryParam(search, 'token');
  }
  if (!token) return null;
  var path = window.location.pathname || '';
  if (/\/verify-email\/?$/i.test(path)) emailTokenFlow = 'verify';
  else if (/\/reset-password\/?$/i.test(path)) emailTokenFlow = 'reset';
  else emailTokenFlow = null;
  if (!emailTokenFlow) return null;
  emailTokenValue = token;
  /* 清查询串不用 location.replace：整页重载会丢掉刚捕获的内存 token；
   * replaceState 同样清空地址栏查询串且不产生导航。 */
  try {
    window.history.replaceState(null, '', window.location.pathname);
  } catch (e2) { /* 老浏览器降级：保留查询串，flow 变量已置位且消费后清零 */ }
  return emailTokenFlow;
}

/* 验证流：POST /api/email/verify → toast 结果。
 * 已登录时登录浮层本就关闭（onAuthSuccess 已跑）；未登录时保留登录浮层
 * 引导登录（此时关闭浮层会暴露未初始化的页面外壳）。 */
function handleEmailVerifyToken() {
  var token = emailTokenValue;
  emailTokenFlow = null;
  emailTokenValue = '';
  if (typeof apiAdapter === 'undefined' || !apiAdapter.verifyEmail) {
    showToast('邮箱验证失败：服务暂不可用', 'error');
    return;
  }
  apiAdapter.verifyEmail(token).then(function(result) {
    if (result.ok) {
      showToast('邮箱验证成功，现在可以正常使用了', 'success');
    } else {
      showToast(result.msg || '验证失败，链接可能已失效', 'error');
    }
  });
}

/* 重置流入口：弹出登录浮层内的独立重置表单（替代注册 tab 位） */
function openResetPasswordForm() {
  var overlay = document.getElementById('authOverlay');
  var form = document.getElementById('authResetPassword');
  if (!overlay || !form) return;
  var loginForm = document.getElementById('authLogin');
  var registerForm = document.getElementById('authRegister');
  var forgotForm = document.getElementById('authForgotPassword');
  if (loginForm) loginForm.style.display = 'none';
  if (registerForm) registerForm.style.display = 'none';
  if (forgotForm) forgotForm.style.display = 'none';
  var hidden = document.getElementById('resetToken');
  if (hidden) hidden.value = emailTokenValue;
  form.style.display = '';
  overlay.style.display = 'flex';
  var first = document.getElementById('resetNewPwd');
  if (first) first.focus();
}

/* 重置表单提交：前端先校验 ≥8 位与两次一致，再 POST /api/email/reset-password（后端同口径策略） */
var emailTokenFlowWired = false;
function setupEmailTokenFlows() {
  if (emailTokenFlowWired) return;
  emailTokenFlowWired = true;
  var form = document.getElementById('authResetPassword');
  if (!form) return;
  form.addEventListener('submit', function(e) {
    e.preventDefault();
    var hidden = document.getElementById('resetToken');
    var token = emailTokenValue || (hidden ? hidden.value : '');
    if (emailTokenFlow !== 'reset' || !token) {
      showToast('重置链接无效或已过期，请重新申请', 'error');
      return;
    }
    var pwd = document.getElementById('resetNewPwd') ? document.getElementById('resetNewPwd').value : '';
    var pwd2 = document.getElementById('resetNewPwd2') ? document.getElementById('resetNewPwd2').value : '';
    if (!pwd || pwd.length < 8) { showToast('新密码至少8个字符', 'error'); return; }
    if (pwd !== pwd2) { showToast('两次密码不一致', 'error'); return; }
    var submitBtn = document.getElementById('resetSubmitBtn');
    if (submitBtn) submitBtn.disabled = true;
    apiAdapter.resetPassword(token, pwd).then(function(result) {
      if (submitBtn) submitBtn.disabled = false;
      if (result.ok) {
        showToast('密码已重置，请用新密码登录', 'success');
        /* 一次性消费：清内存 token 与表单，切回登录 tab */
        emailTokenFlow = null;
        emailTokenValue = '';
        if (hidden) hidden.value = '';
        document.getElementById('resetNewPwd').value = '';
        document.getElementById('resetNewPwd2').value = '';
        form.style.display = 'none';
        var loginForm = document.getElementById('authLogin');
        if (loginForm) loginForm.style.display = '';
        var tabLogin = document.getElementById('authTabLogin');
        var tabRegister = document.getElementById('authTabRegister');
        if (tabLogin) { tabLogin.classList.add('active'); tabLogin.setAttribute('aria-selected', 'true'); }
        if (tabRegister) { tabRegister.classList.remove('active'); tabRegister.setAttribute('aria-selected', 'false'); }
      } else {
        showToast(result.msg || '密码重置失败', 'error');
      }
    });
  });
}

function initApp() {
  initAuthUI();
  var tokenFlow = captureEmailToken();
  if (tokenFlow === 'reset') {
    openResetPasswordForm();
    return;
  }
  if (tokenFlow === 'verify') handleEmailVerifyToken();
  if (!authModule.isLoggedIn()) {
    document.getElementById('authOverlay').style.display = 'flex';
    return;
  }
  onAuthSuccess();
}

function onAuthSuccess() {
  document.getElementById('authOverlay').style.display = 'none';
  var displayName = authModule.getCurrentUser() || '游客';
  var uname = document.getElementById('navUsername');
  if (uname) uname.textContent = displayName;
  var sname = document.getElementById('settingsUsername');
  if (sname) sname.textContent = displayName;
  state = loadState();
  if (state.darkMode) document.documentElement.setAttribute('data-theme', 'dark');
  else document.documentElement.setAttribute('data-theme', 'light');
  var themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.textContent = state.darkMode ? '☀️' : '🌙';
    themeToggle.addEventListener('click', function() {
      state.darkMode = !state.darkMode;
      document.documentElement.setAttribute('data-theme', state.darkMode ? 'dark' : 'light');
      themeToggle.textContent = state.darkMode ? '☀️' : '🌙';
      var darkToggle = document.getElementById('darkModeToggle');
      if (darkToggle) darkToggle.checked = state.darkMode;
      saveState();
    });
  }
  var hamburgerBtn = document.getElementById('hamburgerBtn');
  var navLinksEl = document.querySelector('.nav-links');
  if (hamburgerBtn && navLinksEl) {
    hamburgerBtn.addEventListener('click', function() {
      navLinksEl.classList.toggle('mobile-open');
      // 展开菜单时自动展开当前页所在分组
      if (navLinksEl.classList.contains('mobile-open')) {
        var activeLink = navLinksEl.querySelector('.nav-link.active');
        var activeGroup = activeLink ? activeLink.closest('.nav-group') : null;
        if (activeGroup) activeGroup.classList.add('open');
      }
    });
  }
  document.querySelectorAll('.nav-group-toggle').forEach(function(toggle) {
    toggle.addEventListener('click', function() {
      var isOpen = this.parentElement.classList.toggle('open');
      this.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  });
  document.querySelectorAll('[data-page]').forEach(function(item) {
    item.addEventListener('click', function() {
      navigateTo('page-' + this.getAttribute('data-page'));
      var nl = document.querySelector('.nav-links');
      if (nl) nl.classList.remove('mobile-open');
      // Auto-scroll active nav link into view
      if (this.scrollIntoView) this.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    });
  });
  document.querySelectorAll('.lesson-card').forEach(function(card) {
    card.addEventListener('click', function() {
      var page = this.getAttribute('data-page');
      if (page) navigateTo('page-' + page);
    });
    card.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        var page = this.getAttribute('data-page');
        if (page) navigateTo('page-' + page);
      }
    });
  });
  var modalClose = document.getElementById('modalClose');
  if (modalClose) modalClose.addEventListener('click', function() { hideModal(false); });
  var modalCancel = document.getElementById('modalCancel');
  if (modalCancel) modalCancel.addEventListener('click', function() { hideModal(false); });
  var modalConfirm = document.getElementById('modalConfirm');
  if (modalConfirm) modalConfirm.addEventListener('click', function() { hideModal(true); });
  document.querySelectorAll('[data-game]').forEach(function(tab) {
    tab.addEventListener('click', function() {
      document.querySelectorAll('[data-game]').forEach(function(t) { t.classList.remove('active'); });
      tab.classList.add('active');
      document.querySelectorAll('.game-panel').forEach(function(p) { p.classList.remove('active'); });
      var panel = document.getElementById('game-' + tab.getAttribute('data-game'));
      if (panel) panel.classList.add('active');
    });
  });
  document.querySelectorAll('.feature-tab').forEach(function(tab) {
    tab.addEventListener('click', function() {
      document.querySelectorAll('.feature-tab').forEach(function(t) { t.classList.remove('active'); });
      tab.classList.add('active');
      document.querySelectorAll('.feature-panel').forEach(function(p) { p.classList.remove('active'); });
      var panel = document.getElementById('panel-' + tab.getAttribute('data-tab'));
      if (panel) panel.classList.add('active');
    });
  });
  var wodSpeak = document.getElementById('wodSpeak');
  if (wodSpeak) {
    wodSpeak.addEventListener('click', function() {
      var word = document.querySelector('.wod-word');
      if (word) speak(word.textContent);
    });
  }
  var wodRefresh = document.getElementById('wodRefresh');
  if (wodRefresh) {
    wodRefresh.addEventListener('click', function() {
      renderWordOfDay();
      showToast('Word of the day refreshed!', 'info');
    });
  }
  vocabModule.init();
  domainVocabModule.init();
  grammarModule.init();
  readingModule.init();
  listeningModule.init();
  writingModule.init();
  matchGame.init();
  scrambleGame.init();
  speedGame.init();
  dailyChallenge.init();
  levelTest.init();
  grammarRef.init();
  aiModule.init();
  translateModule.init();
  settingsModule.init();
  clozeModule.init();
  speakingModule.init();
  renderWordOfDay();
  updateHomeStats();
  initKeyboardShortcuts();

  /* New feature initializers */
  setupPasswordStrength();
  setupAvatarNickname();
  loadEmailStatus();
  setupReminders();
  loadSessions();
  loadActivityLogs();
  setupAccountDeletion();
  setupForgotPassword();
}

function initAuthUI() {
  var tabLogin = document.getElementById('authTabLogin');
  var tabRegister = document.getElementById('authTabRegister');
  var formLogin = document.getElementById('authLogin');
  var formRegister = document.getElementById('authRegister');

  function switchTab(tab) {
    if (tab === 'login') {
      tabLogin.classList.add('active');
      tabRegister.classList.remove('active');
      formLogin.style.display = '';
      formRegister.style.display = 'none';
    } else {
      tabRegister.classList.add('active');
      tabLogin.classList.remove('active');
      formRegister.style.display = '';
      formLogin.style.display = 'none';
    }
  }

  if (tabLogin) tabLogin.addEventListener('click', function() { switchTab('login'); });
  if (tabRegister) tabRegister.addEventListener('click', function() { switchTab('register'); });

  var guestBtn = document.getElementById('authGuestBtn');
  if (guestBtn) guestBtn.addEventListener('click', function() {
    authModule.enterGuestMode();
    onAuthSuccess();
    showToast('已进入游客模式，学习数据仅保存在本浏览器', 'info');
  });

  if (formLogin) formLogin.addEventListener('submit', function(e) {
    e.preventDefault();
    var username = document.getElementById('loginUsername').value.trim();
    var password = document.getElementById('loginPassword').value;
    // Try server login first
    if (typeof apiAdapter !== 'undefined') {
      apiAdapter.login(username, password).then(function(result) {
        if (result.ok) {
          authModule.setCurrentUser(username);
          if (result.state) {
            if (!state) state = loadState();
            Object.keys(DEFAULT_STATE).forEach(function(k) {
              if (result.state.hasOwnProperty(k)) state[k] = result.state[k];
            });
            localStorage.setItem(getStateKey(), JSON.stringify(state));
          }
          onAuthSuccess();
          checkAndPromptMigration();
        } else {
          // Fallback to local auth
          var localResult = authModule.login(username, password);
          if (localResult.ok) {
            onAuthSuccess();
          } else {
            showToast(result.msg || localResult.msg, 'error');
          }
        }
      });
    } else {
      var result = authModule.login(username, password);
      if (result.ok) {
        onAuthSuccess();
      } else {
        showToast(result.msg, 'error');
      }
    }
  });

  if (formRegister) formRegister.addEventListener('submit', function(e) {
    e.preventDefault();
    var username = document.getElementById('regUsername').value.trim();
    var password = document.getElementById('regPassword').value;
    var password2 = document.getElementById('regPassword2').value;
    if (password !== password2) {
      showToast('两次密码不一致', 'error');
      return;
    }
    if (typeof apiAdapter !== 'undefined') {
      apiAdapter.register(username, password).then(function(result) {
        if (result.ok) {
          authModule.setCurrentUser(username);
          onAuthSuccess();
          showToast('注册成功，欢迎使用！', 'success');
        } else {
          showToast(result.msg, 'error');
        }
      });
    } else {
      var result = authModule.register(username, password);
      if (result.ok) {
        authModule.login(username, password);
        onAuthSuccess();
        showToast('注册成功，欢迎使用！', 'success');
      } else {
        showToast(result.msg, 'error');
      }
    }
  });

  var navLogout = document.getElementById('navLogout');
  if (navLogout) navLogout.addEventListener('click', function() { doLogout(); });

  var settingsLogout = document.getElementById('settingsLogout');
  if (settingsLogout) settingsLogout.addEventListener('click', function() { doLogout(); });

  var changePwdBtn = document.getElementById('changePasswordBtn');
  var changePwdForm = document.getElementById('changePasswordForm');
  if (changePwdBtn && changePwdForm) {
    changePwdBtn.addEventListener('click', function() {
      changePwdForm.style.display = changePwdForm.style.display === 'none' ? '' : 'none';
    });
  }
  var savePwdBtn = document.getElementById('savePasswordBtn');
  if (savePwdBtn) {
    savePwdBtn.addEventListener('click', function() {
      var oldPwd = document.getElementById('oldPassword').value;
      var newPwd = document.getElementById('newPassword').value;
      if (!oldPwd) { showToast('请输入原密码', 'error'); return; }
      if (!newPwd || newPwd.length < 6) { showToast('新密码至少6个字符', 'error'); return; }

      var isGuest = false;
      try { isGuest = localStorage.getItem('englishLearnGuestMode') === '1'; } catch (e) {}

      // 登录态（服务器账号）：走服务端改密（旧密码错误为 401 凭证错误，err.message 透传后端文案）；
      // 成功后同步本地 authModule（saveUsers），保证离线兜底逻辑一致。
      if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn() && !isGuest) {
        apiAdapter.changePassword(oldPwd, newPwd).then(function(result) {
          if (!result.ok) {
            showToast(result.msg || '密码修改失败', 'error');
            return;
          }
          var username = authModule.getCurrentUser();
          if (username) {
            var users = authModule.getUsers();
            if (users[username]) {
              var salt = authModule._generateSalt();
              users[username].password = authModule.hashPassword(newPwd, salt);
              users[username].salt = salt;
              authModule.saveUsers(users);
            } else {
              authModule.register(username, newPwd);
            }
          }
          showToast(result.msg || '密码修改成功', 'success');
          changePwdForm.style.display = 'none';
          document.getElementById('oldPassword').value = '';
          document.getElementById('newPassword').value = '';
        }).catch(function(err) {
          showToast(err && err.message ? err.message : '密码修改失败', 'error');
        });
        return;
      }

      // 游客/未登录：保留纯本地逻辑
      var result = authModule.changePassword(oldPwd, newPwd);
      if (result.ok) {
        showToast(result.msg, 'success');
        changePwdForm.style.display = 'none';
        document.getElementById('oldPassword').value = '';
        document.getElementById('newPassword').value = '';
      } else {
        showToast(result.msg, 'error');
      }
    });
  }
  var cancelPwdBtn = document.getElementById('cancelPasswordBtn');
  if (cancelPwdBtn) {
    cancelPwdBtn.addEventListener('click', function() {
      changePwdForm.style.display = 'none';
    });
  }

  setupForgotPassword();
  setupEmailTokenFlows();
}

function doLogout() {
  if (typeof apiAdapter !== 'undefined') {
    apiAdapter.flushSync().catch(function(e) { console.warn('[Sync] flush failed:', e); });
    apiAdapter.setToken(null);
  }
  authModule.logout();
  location.reload();
}

function checkAndPromptMigration() {
  var username = authModule.getCurrentUser();
  if (!username) return;
  var migrated = localStorage.getItem('englishLearnMigrated_' + username);
  if (migrated) return;

  var localState = null;
  try {
    var saved = localStorage.getItem(getStateKey());
    if (saved) localState = JSON.parse(saved);
  } catch (e) { console.warn('[State] load failed:', e); }

  if (localState && localState.learnedWords && localState.learnedWords.length > 0) {
    setTimeout(function() {
      showModal('迁移本地数据', '<p>检测到本地有学习数据（' + localState.learnedWords.length + ' 个已学单词），是否同步到服务器数据库？</p>', true).then(function(result) {
        if (result && typeof apiAdapter !== 'undefined') {
          apiAdapter.migrateFromLocal(localState).then(function() {
            localStorage.setItem('englishLearnMigrated_' + username, 'true');
            showToast('数据迁移成功！', 'success');
          }).catch(function(err) {
            showToast('迁移失败: ' + err.message, 'danger');
          });
        }
      });
    }, 1000);
  }
}

function initKeyboardShortcuts() {
  document.addEventListener('keydown', function(e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
    if (e.key === 'Escape') {
      hideModal(false);
      var nl = document.querySelector('.nav-links');
      if (nl) nl.classList.remove('mobile-open');
      return;
    }
    var activePage = document.querySelector('.page.active');
    if (!activePage) return;
    var pageId = activePage.id;
    if (pageId === 'page-vocabulary' && vocabModule.started) {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        vocabModule.flipCard();
      } else if (e.key === '1' || e.key === 'ArrowLeft') {
        if (vocabModule.flipped) vocabModule.markKnown();
      } else if (e.key === '2' || e.key === 'ArrowRight') {
        if (vocabModule.flipped) vocabModule.markDontKnow();
      }
    }
    if (pageId === 'page-grammar' && grammarModule.currentTopic && !grammarModule.answered) {
      var optIdx = -1;
      if (e.key === '1') optIdx = 0;
      else if (e.key === '2') optIdx = 1;
      else if (e.key === '3') optIdx = 2;
      else if (e.key === '4') optIdx = 3;
      if (optIdx >= 0) grammarModule.checkAnswer(optIdx);
    }
    if (pageId === 'page-grammar' && grammarModule.answered && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      grammarModule.next();
    }
  });
}

document.addEventListener('DOMContentLoaded', initApp);

var extraVocabulary = {
  elementary: [
    {word: "cat", phonetic: "/k\u00e6t/", meaning: "\u732b", example: "The cat is sleeping on the sofa.", note: "A small domesticated carnivorous mammal."},
    {word: "dog", phonetic: "/d\u0252\u0261/", meaning: "\u72d7", example: "The dog barked at the mailman.", note: "A domesticated carnivorous mammal."},
    {word: "run", phonetic: "/r\u028cn/", meaning: "\u8dd1", example: "I run every morning.", note: "To move swiftly on foot."},
    {word: "jump", phonetic: "/d\u0292\u028cmp/", meaning: "\u8df3", example: "The rabbit can jump very high.", note: "To push oneself off the ground."},
    {word: "swim", phonetic: "/sw\u026am/", meaning: "\u6e38\u6cf3", example: "She swims in the pool every summer.", note: "To move through water."},
    {word: "book", phonetic: "/b\u028ak/", meaning: "\u4e66", example: "I am reading a fascinating book.", note: "A written or printed work."},
    {word: "pen", phonetic: "/pen/", meaning: "\u94a2\u7b14", example: "Please write with a pen.", note: "A writing instrument using ink."},
    {word: "tree", phonetic: "/tri\u02d0/", meaning: "\u6811", example: "The tree has green leaves.", note: "A tall perennial woody plant."},
    {word: "fish", phonetic: "/f\u026a\u0283/", meaning: "\u9c7c", example: "There are many fish in the river.", note: "A limbless cold-blooded aquatic animal."},
    {word: "bird", phonetic: "/b\u025c\u02d0rd/", meaning: "\u9e1f", example: "The bird sings beautifully.", note: "A warm-blooded egg-laying vertebrate."},
    {word: "sun", phonetic: "/s\u028cn/", meaning: "\u592a\u9633", example: "The sun rises in the east.", note: "The star around which the earth orbits."},
    {word: "moon", phonetic: "/mu\u02d0n/", meaning: "\u6708\u4eae", example: "The moon is full tonight.", note: "The natural satellite of the earth."},
    {word: "star", phonetic: "/st\u0251\u02d0r/", meaning: "\u661f\u661f", example: "We can see many stars at night.", note: "A fixed luminous point in the night sky."},
    {word: "rain", phonetic: "/re\u026an/", meaning: "\u96e8", example: "The rain is falling gently.", note: "Moisture condensed from the atmosphere."},
    {word: "snow", phonetic: "/sno\u028a/", meaning: "\u96ea", example: "The snow covered the mountains.", note: "Frozen water vapor falling as white flakes."},
    {word: "fire", phonetic: "/fa\u026a\u0259r/", meaning: "\u706b", example: "Keep away from the fire.", note: "Combustion or burning."},
    {word: "water", phonetic: "/\u02c8w\u0254\u02d0t\u0259r/", meaning: "\u6c34", example: "Please drink more water.", note: "A colorless, transparent liquid."},
    {word: "food", phonetic: "/fu\u02d0d/", meaning: "\u98df\u7269", example: "The food tastes delicious.", note: "Any nutritious substance people eat."},
    {word: "milk", phonetic: "/m\u026alk/", meaning: "\u725b\u5976", example: "I drink milk every morning.", note: "A white liquid produced by mammals."},
    {word: "bread", phonetic: "/bred/", meaning: "\u9762\u5305", example: "She bought a loaf of bread.", note: "Food made from flour and water."},
    {word: "hand", phonetic: "/h\u00e6nd/", meaning: "\u624b", example: "Raise your hand if you know.", note: "The end part of a person's arm."},
    {word: "foot", phonetic: "/f\u028at/", meaning: "\u811a", example: "He hurt his foot playing soccer.", note: "The lower extremity of the leg."},
    {word: "eye", phonetic: "/a\u026a/", meaning: "\u773c\u775b", example: "She has beautiful blue eyes.", note: "The organ of sight."},
    {word: "ear", phonetic: "/\u026ar/", meaning: "\u8033\u6735", example: "The rabbit has long ears.", note: "The organ of hearing."},
    {word: "mouth", phonetic: "/ma\u028a\u03b8/", meaning: "\u5634\u5df4", example: "Open your mouth and say ah.", note: "The opening in the face for eating."},
    {word: "nose", phonetic: "/no\u028az/", meaning: "\u9f3b\u5b50", example: "The dog has a keen nose.", note: "The part of the face for breathing and smelling."},
    {word: "face", phonetic: "/fe\u026as/", meaning: "\u8138", example: "She has a round face.", note: "The front part of a person's head."},
    {word: "hair", phonetic: "/her/", meaning: "\u5934\u53d1", example: "She has long black hair.", note: "The mass of thin thread-like structures on the head."},
    {word: "door", phonetic: "/d\u0254\u02d0r/", meaning: "\u95e8", example: "Please close the door.", note: "A hinged barrier used to close an opening."},
    {word: "wall", phonetic: "/w\u0254\u02d0l/", meaning: "\u5899", example: "The wall is painted white.", note: "A continuous vertical brick or stone structure."},
    {word: "floor", phonetic: "/fl\u0254\u02d0r/", meaning: "\u5730\u677f", example: "The floor is made of wood.", note: "The lower surface of a room."},
    {word: "roof", phonetic: "/ru\u02d0f/", meaning: "\u5c4b\u9876", example: "The roof is leaking.", note: "The covering on top of a building."},
    {word: "car", phonetic: "/k\u0251\u02d0r/", meaning: "\u6c7d\u8f66", example: "He drives a red car.", note: "A road vehicle powered by an engine."},
    {word: "bus", phonetic: "/b\u028cs/", meaning: "\u516c\u4ea4\u8f66", example: "I take the bus to school.", note: "A large motor vehicle for passengers."},
    {word: "train", phonetic: "/tre\u026an/", meaning: "\u706b\u8f66", example: "The train arrives at noon.", note: "A connected line of railway cars."},
    {word: "plane", phonetic: "/ple\u026an/", meaning: "\u98de\u673a", example: "The plane is flying high.", note: "A flying vehicle with fixed wings."},
    {word: "boat", phonetic: "/bo\u028at/", meaning: "\u8239", example: "We went on a boat ride.", note: "A small vessel for traveling on water."},
    {word: "ship", phonetic: "/\u0283\u026ap/", meaning: "\u5927\u8239", example: "The ship sailed across the ocean.", note: "A large seagoing vessel."},
    {word: "bike", phonetic: "/ba\u026ak/", meaning: "\u81ea\u884c\u8f66", example: "She rides her bike to work.", note: "A two-wheeled vehicle pedaled by the rider."},
    {word: "road", phonetic: "/ro\u028ad/", meaning: "\u8def", example: "The road is very long.", note: "A wide way leading from one place to another."},
    {word: "street", phonetic: "/stri\u02d0t/", meaning: "\u8857\u9053", example: "The street is very busy.", note: "A public road in a city or town."},
    {word: "bridge", phonetic: "/br\u026ad\u0292/", meaning: "\u6865", example: "The bridge crosses the river.", note: "A structure carrying a road over a river."},
    {word: "park", phonetic: "/p\u0251\u02d0rk/", meaning: "\u516c\u56ed", example: "We played in the park.", note: "A public area for recreation."},
    {word: "shop", phonetic: "/\u0283\u0252p/", meaning: "\u5546\u5e97", example: "The shop opens at nine.", note: "A building where goods are sold."},
    {word: "school", phonetic: "/sku\u02d0l/", meaning: "\u5b66\u6821", example: "I go to school every day.", note: "An institution for educating children."},
    {word: "home", phonetic: "/ho\u028am/", meaning: "\u5bb6", example: "I want to go home.", note: "The place where one lives."},
    {word: "town", phonetic: "/ta\u028an/", meaning: "\u57ce\u9547", example: "The town has a beautiful square.", note: "An urban area smaller than a city."},
    {word: "city", phonetic: "/\u02c8s\u026ati/", meaning: "\u57ce\u5e02", example: "The city is very crowded.", note: "A large town or populated area."},
    {word: "river", phonetic: "/\u02c8r\u026av\u0259r/", meaning: "\u6cb3\u6d41", example: "The river flows to the sea.", note: "A large natural stream of water."},
    {word: "lake", phonetic: "/le\u026ak/", meaning: "\u6e56", example: "We swam in the lake.", note: "A large body of water surrounded by land."},
  ]
};

var extraPhrasalVerbs = [
  {phrase: "look forward to", meaning: "to anticipate with pleasure", example: "I look forward to meeting you."},
  {phrase: "put up with", meaning: "to tolerate or endure", example: "She puts up with his bad habits."},
  {phrase: "come across", meaning: "to find by chance", example: "I came across an old photo."},
  {phrase: "get along with", meaning: "to have a good relationship with", example: "He gets along with everyone."},
  {phrase: "look into", meaning: "to investigate", example: "The police are looking into the case."},
  {phrase: "make up for", meaning: "to compensate for", example: "He tried to make up for his mistake."},
  {phrase: "run out of", meaning: "to have no more of something", example: "We ran out of milk."},
  {phrase: "set up", meaning: "to establish or arrange", example: "They set up a new company."},
  {phrase: "take over", meaning: "to assume control of", example: "She took over the business."},
  {phrase: "turn down", meaning: "to reject or refuse", example: "He turned down the offer."},
  {phrase: "work out", meaning: "to exercise or solve", example: "I work out at the gym three times a week."},
  {phrase: "break down", meaning: "to stop functioning", example: "The car broke down on the highway."},
  {phrase: "call off", meaning: "to cancel", example: "They called off the meeting."},
  {phrase: "carry on", meaning: "to continue", example: "Please carry on with your work."},
  {phrase: "drop by", meaning: "to visit informally", example: "Feel free to drop by anytime."},
  {phrase: "figure out", meaning: "to understand or solve", example: "I finally figured out the answer."},
  {phrase: "give away", meaning: "to give as a present", example: "She gave away all her old clothes."},
  {phrase: "hand in", meaning: "to submit", example: "Please hand in your homework tomorrow."},
  {phrase: "keep up with", meaning: "to stay at the same level", example: "He tries to keep up with the latest news."},
  {phrase: "leave out", meaning: "to omit", example: "Do not leave out any important details."},
  {phrase: "pass away", meaning: "to die", example: "His grandfather passed away last year."},
  {phrase: "point out", meaning: "to draw attention to", example: "She pointed out the error in the report."},
  {phrase: "put off", meaning: "to postpone", example: "Never put off until tomorrow what you can do today."},
  {phrase: "rule out", meaning: "to exclude as a possibility", example: "We cannot rule out any options."},
  {phrase: "show up", meaning: "to appear or arrive", example: "He finally showed up at the party."},
  {phrase: "take apart", meaning: "to disassemble", example: "He took apart the clock to fix it."},
  {phrase: "think over", meaning: "to consider carefully", example: "Let me think over your proposal."},
  {phrase: "try on", meaning: "to test clothing", example: "Can I try on this shirt?"},
  {phrase: "use up", meaning: "to consume completely", example: "She used up all the ingredients."},
  {phrase: "watch out", meaning: "to be careful", example: "Watch out for the wet floor!"},
];

var extraIdioms = [
  {idiom: "hit the nail on the head", meaning: "to describe exactly what is causing a situation or problem", example: "You hit the nail on the head with that analysis."},
  {idiom: "a penny for your thoughts", meaning: "a way of asking what someone is thinking", example: "You seem deep in thought. A penny for your thoughts?"},
  {idiom: "back to the drawing board", meaning: "to start over because a plan failed", example: "The prototype did not work, so it is back to the drawing board."},
  {idiom: "barking up the wrong tree", meaning: "to pursue a false lead", example: "If you think I took it, you are barking up the wrong tree."},
  {idiom: "beat around the bush", meaning: "to avoid talking about the main topic", example: "Stop beating around the bush and tell me what happened."},
  {idiom: "best of both worlds", meaning: "a situation where one can enjoy two different opportunities", example: "Working from home gives me the best of both worlds."},
  {idiom: "bite the bullet", meaning: "to endure a painful experience", example: "I just have to bite the bullet and go to the dentist."},
  {idiom: "break a leg", meaning: "good luck especially before a performance", example: "Break a leg at your audition tonight!"},
  {idiom: "call it a day", meaning: "to stop working on something", example: "Let us call it a day and continue tomorrow."},
  {idiom: "cut somebody some slack", meaning: "to not judge someone too harshly", example: "Give him a break, he is going through a tough time."},
  {idiom: "cutting corners", meaning: "to do something poorly to save time or money", example: "Do not cut corners on safety."},
  {idiom: "easy does it", meaning: "to slow down or do something carefully", example: "Easy does it, we do not want to drop it."},
  {idiom: "get out of hand", meaning: "to lose control", example: "The party got out of hand."},
  {idiom: "get something out of your system", meaning: "to do something to get rid of a desire", example: "Go ahead and scream to get it out of your system."},
  {idiom: "get your act together", meaning: "to organize yourself to work effectively", example: "You need to get your act together before the exam."},
  {idiom: "give someone the benefit of the doubt", meaning: "to believe someone is telling the truth", example: "I will give him the benefit of the doubt this time."},
  {idiom: "go back to the drawing board", meaning: "to start again from the beginning", example: "The plan failed, so we go back to the drawing board."},
  {idiom: "hang in there", meaning: "to not give up", example: "Hang in there, things will get better."},
  {idiom: "hit the sack", meaning: "to go to bed", example: "I am exhausted. Time to hit the sack."},
  {idiom: "it is not rocket science", meaning: "it is not difficult", example: "Come on, it is not rocket science."},
];

var extraIrregularVerbs = [
  {base: "arise", past: "arose", participle: "arisen", meaning: "\u51fa\u73b0"},
  {base: "awake", past: "awoke", participle: "awoken", meaning: "\u9192\u6765"},
  {base: "bear", past: "bore", participle: "borne", meaning: "\u627f\u53d7"},
  {base: "beat", past: "beat", participle: "beaten", meaning: "\u6253\u8d25"},
  {base: "become", past: "became", participle: "become", meaning: "\u6210\u4e3a"},
  {base: "begin", past: "began", participle: "begun", meaning: "\u5f00\u59cb"},
  {base: "bend", past: "bent", participle: "bent", meaning: "\u5f2f\u66f2"},
  {base: "bet", past: "bet", participle: "bet", meaning: "\u6253\u8d4c"},
  {base: "bind", past: "bound", participle: "bound", meaning: "\u7ed1\u5b9a"},
  {base: "bite", past: "bit", participle: "bitten", meaning: "\u54ac"},
  {base: "bleed", past: "bled", participle: "bled", meaning: "\u6d41\u8840"},
  {base: "blow", past: "blew", participle: "blown", meaning: "\u5439"},
  {base: "break", past: "broke", participle: "broken", meaning: "\u6253\u7834"},
  {base: "breed", past: "bred", participle: "bred", meaning: "\u7e41\u6b96"},
  {base: "bring", past: "brought", participle: "brought", meaning: "\u5e26\u6765"},
  {base: "build", past: "built", participle: "built", meaning: "\u5efa\u9020"},
  {base: "burn", past: "burnt", participle: "burnt", meaning: "\u71c3\u70e7"},
  {base: "burst", past: "burst", participle: "burst", meaning: "\u7206\u53d1"},
  {base: "cast", past: "cast", participle: "cast", meaning: "\u6295\u63b7"},
  {base: "catch", past: "caught", participle: "caught", meaning: "\u6293\u4f4f"},
  {base: "choose", past: "chose", participle: "chosen", meaning: "\u9009\u62e9"},
  {base: "cling", past: "clung", participle: "clung", meaning: "\u7d27\u8d34"},
  {base: "come", past: "came", participle: "come", meaning: "\u6765"},
  {base: "cost", past: "cost", participle: "cost", meaning: "\u82b1\u8d39"},
  {base: "creep", past: "crept", participle: "crept", meaning: "\u722c\u884c"},
  {base: "cut", past: "cut", participle: "cut", meaning: "\u5207"},
  {base: "deal", past: "dealt", participle: "dealt", meaning: "\u5904\u7406"},
  {base: "dig", past: "dug", participle: "dug", meaning: "\u6316"},
  {base: "do", past: "did", participle: "done", meaning: "\u505a"},
  {base: "draw", past: "drew", participle: "drawn", meaning: "\u753b"},
  {base: "dream", past: "dreamt", participle: "dreamt", meaning: "\u505a\u68a6"},
  {base: "drink", past: "drank", participle: "drunk", meaning: "\u559d"},
  {base: "drive", past: "drove", participle: "driven", meaning: "\u9a7e\u9a76"},
  {base: "dwell", past: "dwelt", participle: "dwelt", meaning: "\u5c45\u4f4f"},
  {base: "eat", past: "ate", participle: "eaten", meaning: "\u5403"},
  {base: "fall", past: "fell", participle: "fallen", meaning: "\u6389\u843d"},
  {base: "feed", past: "fed", participle: "fed", meaning: "\u5582\u517b"},
  {base: "feel", past: "felt", participle: "felt", meaning: "\u611f\u89c9"},
  {base: "fight", past: "fought", participle: "fought", meaning: "\u6218\u6597"},
  {base: "find", past: "found", participle: "found", meaning: "\u627e\u5230"},
  {base: "flee", past: "fled", participle: "fled", meaning: "\u9003\u8dd1"},
  {base: "fling", past: "flung", participle: "flung", meaning: "\u629b"},
  {base: "fly", past: "flew", participle: "flown", meaning: "\u98de"},
  {base: "forbid", past: "forbade", participle: "forbidden", meaning: "\u7981\u6b62"},
  {base: "forecast", past: "forecast", participle: "forecast", meaning: "\u9884\u6d4b"},
  {base: "forget", past: "forgot", participle: "forgotten", meaning: "\u5fd8\u8bb0"},
  {base: "forgive", past: "forgave", participle: "forgiven", meaning: "\u539f\u8c05"},
  {base: "freeze", past: "froze", participle: "frozen", meaning: "\u51bb\u7ed3"},
  {base: "get", past: "got", participle: "gotten", meaning: "\u5f97\u5230"},
  {base: "give", past: "gave", participle: "given", meaning: "\u7ed9"},
  {base: "go", past: "went", participle: "gone", meaning: "\u53bb"},
  {base: "grind", past: "ground", participle: "ground", meaning: "\u78e8\u788e"},
  {base: "grow", past: "grew", participle: "grown", meaning: "\u6210\u957f"},
  {base: "hang", past: "hung", participle: "hung", meaning: "\u60ac\u6302"},
  {base: "have", past: "had", participle: "had", meaning: "\u6709"},
  {base: "hear", past: "heard", participle: "heard", meaning: "\u542c\u5230"},
  {base: "hide", past: "hid", participle: "hidden", meaning: "\u9690\u85cf"},
  {base: "hit", past: "hit", participle: "hit", meaning: "\u51fb\u6253"},
  {base: "hold", past: "held", participle: "held", meaning: "\u62ff\u7740"},
  {base: "hurt", past: "hurt", participle: "hurt", meaning: "\u4f24\u5bb3"},
  {base: "keep", past: "kept", participle: "kept", meaning: "\u4fdd\u6301"},
  {base: "kneel", past: "knelt", participle: "knelt", meaning: "\u8dea\u4e0b"},
  {base: "knit", past: "knit", participle: "knit", meaning: "\u7f16\u7ec7"},
  {base: "know", past: "knew", participle: "known", meaning: "\u77e5\u9053"},
  {base: "lay", past: "laid", participle: "laid", meaning: "\u653e\u7f6e"},
  {base: "lead", past: "led", participle: "led", meaning: "\u9886\u5bfc"},
  {base: "lean", past: "leant", participle: "leant", meaning: "\u503e\u659c"},
  {base: "leap", past: "leapt", participle: "leapt", meaning: "\u8df3\u8dc3"},
  {base: "learn", past: "learnt", participle: "learnt", meaning: "\u5b66\u4e60"},
  {base: "leave", past: "left", participle: "left", meaning: "\u79bb\u5f00"},
  {base: "lend", past: "lent", participle: "lent", meaning: "\u501f\u51fa"},
  {base: "let", past: "let", participle: "let", meaning: "\u8ba9"},
  {base: "lie", past: "lay", participle: "lain", meaning: "\u8eba"},
  {base: "light", past: "lit", participle: "lit", meaning: "\u70b9\u71c3"},
  {base: "lose", past: "lost", participle: "lost", meaning: "\u4e22\u5931"},
  {base: "make", past: "made", participle: "made", meaning: "\u5236\u4f5c"},
  {base: "mean", past: "meant", participle: "meant", meaning: "\u610f\u5473\u7740"},
  {base: "meet", past: "met", participle: "met", meaning: "\u9047\u89c1"},
  {base: "mow", past: "mowed", participle: "mown", meaning: "\u5272\u8349"},
  {base: "pay", past: "paid", participle: "paid", meaning: "\u652f\u4ed8"},
  {base: "plead", past: "pled", participle: "pled", meaning: "\u6073\u6c42"},
  {base: "put", past: "put", participle: "put", meaning: "\u653e"},
  {base: "quit", past: "quit", participle: "quit", meaning: "\u9000\u51fa"},
  {base: "read", past: "read", participle: "read", meaning: "\u9605\u8bfb"},
  {base: "ride", past: "rode", participle: "ridden", meaning: "\u9a91"},
  {base: "ring", past: "rang", participle: "rung", meaning: "\u54cd\u94c3"},
  {base: "rise", past: "rose", participle: "risen", meaning: "\u4e0a\u5347"},
  {base: "run", past: "ran", participle: "run", meaning: "\u8dd1"},
  {base: "saw", past: "sawed", participle: "sawn", meaning: "\u952f"},
  {base: "say", past: "said", participle: "said", meaning: "\u8bf4"},
  {base: "see", past: "saw", participle: "seen", meaning: "\u770b\u89c1"},
  {base: "seek", past: "sought", participle: "sought", meaning: "\u5bfb\u627e"},
  {base: "sell", past: "sold", participle: "sold", meaning: "\u5356"},
  {base: "send", past: "sent", participle: "sent", meaning: "\u53d1\u9001"},
  {base: "set", past: "set", participle: "set", meaning: "\u8bbe\u7f6e"},
  {base: "sew", past: "sewed", participle: "sewn", meaning: "\u7f1d"},
  {base: "shake", past: "shook", participle: "shaken", meaning: "\u6447\u6643"},
  {base: "shed", past: "shed", participle: "shed", meaning: "\u8131\u843d"},
  {base: "shine", past: "shone", participle: "shone", meaning: "\u7167\u8000"},
  {base: "shoot", past: "shot", participle: "shot", meaning: "\u5c04\u51fb"},
  {base: "show", past: "showed", participle: "shown", meaning: "\u5c55\u793a"},
  {base: "shrink", past: "shrank", participle: "shrunk", meaning: "\u7f29\u6c34"},
  {base: "shut", past: "shut", participle: "shut", meaning: "\u5173\u95ed"},
  {base: "sing", past: "sang", participle: "sung", meaning: "\u5531\u6b4c"},
  {base: "sink", past: "sank", participle: "sunk", meaning: "\u4e0b\u6c89"},
  {base: "sit", past: "sat", participle: "sat", meaning: "\u5750"},
  {base: "sleep", past: "slept", participle: "slept", meaning: "\u7761\u89c9"},
  {base: "slide", past: "slid", participle: "slid", meaning: "\u6ed1\u52a8"},
  {base: "smell", past: "smelt", participle: "smelt", meaning: "\u95fb"},
  {base: "sow", past: "sowed", participle: "sown", meaning: "\u64ad\u79cd"},
  {base: "speak", past: "spoke", participle: "spoken", meaning: "\u8bf4\u8bdd"},
  {base: "speed", past: "sped", participle: "sped", meaning: "\u52a0\u901f"},
  {base: "spell", past: "spelt", participle: "spelt", meaning: "\u62fc\u5199"},
  {base: "spend", past: "spent", participle: "spent", meaning: "\u82b1\u8d39"},
  {base: "spill", past: "spilt", participle: "spilt", meaning: "\u6ea2\u51fa"},
  {base: "spin", past: "spun", participle: "spun", meaning: "\u65cb\u8f6c"},
  {base: "spit", past: "spat", participle: "spat", meaning: "\u5410"},
  {base: "split", past: "split", participle: "split", meaning: "\u5206\u88c2"},
  {base: "spread", past: "spread", participle: "spread", meaning: "\u4f20\u64ad"},
  {base: "spring", past: "sprang", participle: "sprung", meaning: "\u8df3\u8dc3"},
  {base: "stand", past: "stood", participle: "stood", meaning: "\u7ad9\u7acb"},
  {base: "steal", past: "stole", participle: "stolen", meaning: "\u5077"},
  {base: "stick", past: "stuck", participle: "stuck", meaning: "\u7c98\u8d34"},
  {base: "sting", past: "stung", participle: "stung", meaning: "\u523a"},
  {base: "stink", past: "stank", participle: "stunk", meaning: "\u53d1\u81ed"},
  {base: "strike", past: "struck", participle: "struck", meaning: "\u51fb\u6253"},
  {base: "swear", past: "swore", participle: "sworn", meaning: "\u53d1\u8a93"},
  {base: "sweep", past: "swept", participle: "swept", meaning: "\u6253\u626b"},
  {base: "swim", past: "swam", participle: "swum", meaning: "\u6e38\u6cf3"},
  {base: "swing", past: "swung", participle: "swung", meaning: "\u6447\u6446"},
  {base: "take", past: "took", participle: "taken", meaning: "\u62ff"},
  {base: "teach", past: "taught", participle: "taught", meaning: "\u6559"},
  {base: "tear", past: "tore", participle: "torn", meaning: "\u6495"},
  {base: "tell", past: "told", participle: "told", meaning: "\u544a\u8bc9"},
  {base: "think", past: "thought", participle: "thought", meaning: "\u60f3"},
  {base: "throw", past: "threw", participle: "thrown", meaning: "\u6254"},
  {base: "thrust", past: "thrust", participle: "thrust", meaning: "\u731b\u63a8"},
  {base: "tread", past: "trod", participle: "trodden", meaning: "\u8e29"},
  {base: "understand", past: "understood", participle: "understood", meaning: "\u7406\u89e3"},
  {base: "upset", past: "upset", participle: "upset", meaning: "\u4f7f\u5fc3\u70e6"},
  {base: "wake", past: "woke", participle: "woken", meaning: "\u9192\u6765"},
  {base: "wear", past: "wore", participle: "worn", meaning: "\u7a7f"},
  {base: "weave", past: "wove", participle: "woven", meaning: "\u7f16\u7ec7"},
  {base: "weep", past: "wept", participle: "wept", meaning: "\u54ed\u6ce3"},
  {base: "win", past: "won", participle: "won", meaning: "\u8d62"},
  {base: "wind", past: "wound", participle: "wound", meaning: "\u7f20\u7ed5"},
  {base: "wring", past: "wrung", participle: "wrung", meaning: "\u62e7"},
  {base: "write", past: "wrote", participle: "written", meaning: "\u5199"},
];

var extraDailyQuestions = [
  {question: "Choose the correct preposition: \"She is interested ___ art.\"", options: ["in", "on", "at", "for"], answer: 0},
  {question: "Which word is a synonym of \"happy\"?", options: ["sad", "joyful", "angry", "tired"], answer: 1},
  {question: "Complete: \"If I ___ rich, I would travel the world.\"", options: ["am", "was", "were", "be"], answer: 2},
  {question: "What does \"abundant\" mean?", options: ["scarce", "plentiful", "small", "rare"], answer: 1},
  {question: "Choose the correct form: \"She has ___ to the store.\"", options: ["go", "went", "gone", "going"], answer: 2},
  {question: "Which is the past tense of \"teach\"?", options: ["teached", "taught", "teaching", "teaches"], answer: 1},
  {question: "Complete: \"The book ___ I borrowed is excellent.\"", options: ["who", "which", "whom", "whose"], answer: 1},
  {question: "What does \"reluctant\" mean?", options: ["eager", "unwilling", "happy", "excited"], answer: 1},
  {question: "Choose the correct word: \"He ___ his homework before dinner.\"", options: ["finishes", "finish", "finishing", "finished"], answer: 3},
  {question: "Which sentence is correct?", options: ["He does not like it.", "He does not likes it.", "He does not like it.", "He not like it."], answer: 0},
  {question: "What is the plural of \"child\"?", options: ["childs", "children", "childen", "child-s"], answer: 1},
  {question: "Complete: \"I wish I ___ speak French.\"", options: ["can", "could", "would", "should"], answer: 1},
  {question: "What does \"meticulous\" mean?", options: ["careless", "very careful", "lazy", "quick"], answer: 1},
  {question: "Choose the correct form: \"Neither John ___ Mary could attend.\"", options: ["or", "and", "nor", "but"], answer: 2},
  {question: "What is the antonym of \"ancient\"?", options: ["old", "modern", "classic", "historic"], answer: 1},
  {question: "Complete: \"By the time we arrived, the movie ___ started.\"", options: ["has", "have", "had", "was"], answer: 2},
  {question: "Which word means \"to make something smaller\"?", options: ["increase", "expand", "reduce", "extend"], answer: 2},
  {question: "Choose the correct spelling:", options: ["accomodation", "accommodation", "acomodation", "accomodasion"], answer: 1},
  {question: "What does \"ubiquitous\" mean?", options: ["rare", "found everywhere", "unique", "hidden"], answer: 1},
  {question: "Complete: \"She asked me ___ I was going.\"", options: ["that", "what", "where", "which"], answer: 2},
  {question: "Which is the superlative of \"good\"?", options: ["goodest", "most good", "best", "better"], answer: 2},
  {question: "What does \"procrastinate\" mean?", options: ["to delay", "to hurry", "to help", "to plan"], answer: 0},
  {question: "Choose the correct preposition: \"He is good ___ mathematics.\"", options: ["in", "on", "at", "for"], answer: 2},
  {question: "Complete: \"I have been living here ___ 2010.\"", options: ["for", "since", "from", "at"], answer: 1},
  {question: "What does \"benevolent\" mean?", options: ["cruel", "kind and generous", "selfish", "angry"], answer: 1},
  {question: "Which is correct?", options: ["Their going home.", "There going home.", "They are going home.", "Theyre going home."], answer: 2},
  {question: "Complete: \"___ it rains, we will have the picnic.\"", options: ["If", "Unless", "Although", "Because"], answer: 1},
  {question: "What does \"elaborate\" mean?", options: ["simple", "detailed and complicated", "boring", "quick"], answer: 1},
  {question: "Choose the correct tense: \"She ___ English for five years.\"", options: ["studies", "studied", "has been studying", "is studying"], answer: 2},
  {question: "What is the past participle of \"write\"?", options: ["wrote", "writed", "written", "writing"], answer: 2},
  {question: "Complete: \"He ran fast ___ he could catch the bus.\"", options: ["so that", "although", "because", "but"], answer: 0},
  {question: "What does \"ambiguous\" mean?", options: ["clear", "having multiple meanings", "simple", "obvious"], answer: 1},
  {question: "Choose the correct word: \"The team ___ playing well tonight.\"", options: ["is", "are", "were", "have been"], answer: 0},
  {question: "What does \"inevitable\" mean?", options: ["avoidable", "certain to happen", "impossible", "unlikely"], answer: 1},
  {question: "Complete: \"I would rather you ___ come yesterday.\"", options: ["did not", "had not", "have not", "will not"], answer: 1},
  {question: "Which word means \"to bring together\"?", options: ["separate", "combine", "divide", "scatter"], answer: 1},
  {question: "What is the comparative of \"bad\"?", options: ["badder", "more bad", "worse", "worst"], answer: 2},
  {question: "Complete: \"She suggested that he ___ a doctor.\"", options: ["sees", "see", "saw", "seen"], answer: 1},
  {question: "What does \"contemplate\" mean?", options: ["to ignore", "to think deeply about", "to forget", "to rush"], answer: 1},
  {question: "Choose the correct preposition: \"I am looking forward ___ the holiday.\"", options: ["for", "at", "to", "in"], answer: 2},
];

var extraWritingPrompts = [
  {prompt: "Write about your favorite holiday destination and why you love it.", tips: "Use descriptive adjectives and sensory details.", minWords: 70},
  {prompt: "Describe a challenge you overcame and what you learned from it.", tips: "Include feelings, actions, and reflections.", minWords: 80},
  {prompt: "Write a letter to your future self ten years from now.", tips: "Think about your goals, hopes, and advice.", minWords: 90},
  {prompt: "Describe a person who has influenced you the most.", tips: "Include specific examples and anecdotes.", minWords: 80},
  {prompt: "Write about a book that changed your perspective on life.", tips: "Summarize the key message and your reaction.", minWords: 70},
  {prompt: "Describe your ideal weekend. What would you do?", tips: "Use time expressions and sequence words.", minWords: 60},
  {prompt: "Write about the importance of learning a second language.", tips: "Give reasons and examples to support your view.", minWords: 80},
  {prompt: "Describe a memorable meal you have had.", tips: "Use food vocabulary and sensory descriptions.", minWords: 60},
  {prompt: "Write about the impact of technology on education.", tips: "Discuss both positive and negative aspects.", minWords: 90},
  {prompt: "Describe your morning routine in detail.", tips: "Use sequence words: first, then, next, finally.", minWords: 50},
  {prompt: "Write about a skill you would like to learn and why.", tips: "Explain your motivation and how you would learn it.", minWords: 70},
  {prompt: "Describe a place that makes you feel peaceful.", tips: "Use imagery and descriptive language.", minWords: 70},
  {prompt: "Write about the benefits of reading books.", tips: "Give specific examples and reasons.", minWords: 80},
  {prompt: "Describe your favorite season and what you enjoy about it.", tips: "Use weather vocabulary and personal experiences.", minWords: 60},
  {prompt: "Write about a time when you helped someone.", tips: "Describe the situation and how it made you feel.", minWords: 70},
  {prompt: "Describe your dream job and why it appeals to you.", tips: "Use professional vocabulary and future tenses.", minWords: 80},
  {prompt: "Write about the role of sports in a healthy lifestyle.", tips: "Include benefits and your personal experience.", minWords: 70},
  {prompt: "Describe a cultural tradition in your country.", tips: "Explain its significance and how it is celebrated.", minWords: 80},
  {prompt: "Write about the importance of friendship.", tips: "Give examples from your own life.", minWords: 70},
  {prompt: "Describe an invention that you think changed the world.", tips: "Explain why it is significant.", minWords: 80},
];

var extraReadingPassages = {
  easy: [
    {
      passage: "Tom is a student. He wakes up at seven every morning. He eats breakfast at home and then goes to school by bus. His favorite subject is English. He likes to read storybooks. After school, he plays football with his friends. He does his homework in the evening. He goes to bed at nine. Tom has a cat named Kitty. Kitty likes to sleep on his bed.",
      questions: [
      {
            "question": "What time does Tom wake up?",
            "options": [
                  "At six",
                  "At seven",
                  "At eight",
                  "At nine"
            ],
            "answer": 1
      },
      {
            "question": "How does Tom go to school?",
            "options": [
                  "By car",
                  "By bike",
                  "By bus",
                  "On foot"
            ],
            "answer": 2
      },
      {
            "question": "What is Tom's favorite subject?",
            "options": [
                  "Math",
                  "Science",
                  "English",
                  "Art"
            ],
            "answer": 2
      },
      {
            "question": "What does Tom do after school?",
            "options": [
                  "Reads books",
                  "Plays football",
                  "Watches TV",
                  "Goes shopping"
            ],
            "answer": 1
      }
]
    },
    {
      passage: "Mary lives in a small town near the mountains. She likes to go hiking on weekends. The air is fresh and the views are beautiful. She often sees birds and rabbits on the trails. Mary brings water and sandwiches for lunch. Sometimes her friends go with her. They take many photos and share them online. Mary thinks hiking is the best way to relax.",
      questions: [
      {
            "question": "Where does Mary live?",
            "options": [
                  "In a city",
                  "Near the sea",
                  "Near the mountains",
                  "In a forest"
            ],
            "answer": 2
      },
      {
            "question": "What does Mary do on weekends?",
            "options": [
                  "Goes shopping",
                  "Goes hiking",
                  "Goes swimming",
                  "Goes dancing"
            ],
            "answer": 1
      },
      {
            "question": "What does Mary bring for lunch?",
            "options": [
                  "Pizza and juice",
                  "Water and sandwiches",
                  "Rice and soup",
                  "Fruits and cake"
            ],
            "answer": 1
      },
      {
            "question": "What does Mary think about hiking?",
            "options": [
                  "It is boring",
                  "It is tiring",
                  "It is the best way to relax",
                  "It is dangerous"
            ],
            "answer": 2
      }
]
    },
    {
      passage: "The Smith family has a garden behind their house. They grow tomatoes, carrots, and lettuce. Mr. Smith waters the plants every morning. Mrs. Smith picks the vegetables for dinner. Their children, Jack and Lily, help pull weeds. They also have two apple trees. In autumn, they make apple pie. The whole family enjoys working in the garden together.",
      questions: [
      {
            "question": "What do the Smiths grow in their garden?",
            "options": [
                  "Flowers only",
                  "Tomatoes, carrots, and lettuce",
                  "Only apples",
                  "Rice and wheat"
            ],
            "answer": 1
      },
      {
            "question": "Who waters the plants?",
            "options": [
                  "Mrs. Smith",
                  "Jack",
                  "Lily",
                  "Mr. Smith"
            ],
            "answer": 3
      },
      {
            "question": "What do they make in autumn?",
            "options": [
                  "Tomato soup",
                  "Carrot cake",
                  "Apple pie",
                  "Lettuce salad"
            ],
            "answer": 2
      },
      {
            "question": "How many apple trees do they have?",
            "options": [
                  "One",
                  "Two",
                  "Three",
                  "Four"
            ],
            "answer": 1
      }
]
    },
    {
      passage: "Lisa wants to learn to play the guitar. She bought a guitar last month. She watches online tutorials every day. She practices for one hour after school. Her fingers hurt at first, but now they are stronger. She can play three simple songs. Her dream is to play in a band someday. Her parents support her and bought her a music book.",
      questions: [
      {
            "question": "When did Lisa buy her guitar?",
            "options": [
                  "Last week",
                  "Last month",
                  "Last year",
                  "Yesterday"
            ],
            "answer": 1
      },
      {
            "question": "How long does she practice each day?",
            "options": [
                  "Thirty minutes",
                  "One hour",
                  "Two hours",
                  "Three hours"
            ],
            "answer": 1
      },
      {
            "question": "How many songs can she play?",
            "options": [
                  "One",
                  "Two",
                  "Three",
                  "Five"
            ],
            "answer": 2
      },
      {
            "question": "What is her dream?",
            "options": [
                  "To be a singer",
                  "To play in a band",
                  "To teach music",
                  "To buy more guitars"
            ],
            "answer": 1
      }
]
    },
    {
      passage: "Our school library is big and quiet. There are thousands of books on the shelves. Students can borrow up to three books at a time. The library opens at eight in the morning and closes at five in the afternoon. There are also computers for students to use. A friendly librarian helps everyone find books. Many students study there after school.",
      questions: [
      {
            "question": "How many books can students borrow at a time?",
            "options": [
                  "One",
                  "Two",
                  "Three",
                  "Five"
            ],
            "answer": 2
      },
      {
            "question": "When does the library close?",
            "options": [
                  "At three",
                  "At four",
                  "At five",
                  "At six"
            ],
            "answer": 2
      },
      {
            "question": "What else is available in the library?",
            "options": [
                  "Televisions",
                  "Computers",
                  "Video games",
                  "Musical instruments"
            ],
            "answer": 1
      },
      {
            "question": "Who helps students find books?",
            "options": [
                  "Teachers",
                  "Other students",
                  "The librarian",
                  "The principal"
            ],
            "answer": 2
      }
]
    },
  ],
  medium: [
    {
      passage: "Climate change is one of the biggest challenges facing our planet today. Rising temperatures are causing glaciers to melt and sea levels to rise. Extreme weather events such as hurricanes and droughts are becoming more frequent. Scientists believe that human activities, especially burning fossil fuels, are the main cause. To reduce the impact, countries around the world are investing in renewable energy sources like solar and wind power. Individuals can also help by reducing their carbon footprint through simple actions like using public transport and recycling.",
      questions: [
      {
            "question": "What is causing sea levels to rise?",
            "options": [
                  "Earthquakes",
                  "Rising temperatures",
                  "Volcanic activity",
                  "Deforestation"
            ],
            "answer": 1
      },
      {
            "question": "What do scientists believe is the main cause of climate change?",
            "options": [
                  "Natural cycles",
                  "Solar activity",
                  "Human activities",
                  "Ocean currents"
            ],
            "answer": 2
      },
      {
            "question": "What type of energy sources are countries investing in?",
            "options": [
                  "Nuclear only",
                  "Coal and oil",
                  "Renewable energy",
                  "Gas power"
            ],
            "answer": 2
      },
      {
            "question": "How can individuals reduce their carbon footprint?",
            "options": [
                  "Driving more",
                  "Using public transport",
                  "Buying more products",
                  "Leaving lights on"
            ],
            "answer": 1
      }
]
    },
    {
      passage: "The history of the Internet began in the 1960s when the United States Department of Defense created ARPANET, a network for sharing information between computers. In the 1980s, the World Wide Web was developed by Tim Berners-Lee, making the Internet accessible to ordinary people. Since then, the Internet has transformed communication, commerce, and entertainment. Today, billions of people use the Internet daily for work, education, and socializing. However, concerns about privacy and misinformation have also grown alongside its benefits.",
      questions: [
      {
            "question": "When did the history of the Internet begin?",
            "options": [
                  "1950s",
                  "1960s",
                  "1970s",
                  "1980s"
            ],
            "answer": 1
      },
      {
            "question": "Who developed the World Wide Web?",
            "options": [
                  "Bill Gates",
                  "Steve Jobs",
                  "Tim Berners-Lee",
                  "Mark Zuckerberg"
            ],
            "answer": 2
      },
      {
            "question": "How has the Internet transformed society?",
            "options": [
                  "Only communication",
                  "Only commerce",
                  "Communication, commerce, and entertainment",
                  "Only education"
            ],
            "answer": 2
      },
      {
            "question": "What concerns have grown alongside the Internet?",
            "options": [
                  "Speed issues",
                  "Privacy and misinformation",
                  "Cost of devices",
                  "Language barriers"
            ],
            "answer": 1
      }
]
    },
    {
      passage: "Volunteering is a great way to give back to the community while developing valuable skills. Many organizations rely on volunteers to run their programs. Volunteers can work in schools, hospitals, animal shelters, and environmental projects. Studies show that volunteering can improve mental health by reducing stress and increasing happiness. It also provides opportunities to meet new people and build a professional network. Whether you have a few hours a week or a few days a month, every contribution makes a difference.",
      questions: [
      {
            "question": "What is a benefit of volunteering mentioned in the passage?",
            "options": [
                  "Making money",
                  "Developing valuable skills",
                  "Getting free food",
                  "Traveling abroad"
            ],
            "answer": 1
      },
      {
            "question": "How can volunteering improve mental health?",
            "options": [
                  "By increasing income",
                  "By reducing stress and increasing happiness",
                  "By providing free therapy",
                  "By giving awards"
            ],
            "answer": 1
      },
      {
            "question": "Where can volunteers work?",
            "options": [
                  "Only in offices",
                  "Only in schools",
                  "Schools, hospitals, animal shelters, and environmental projects",
                  "Only outdoors"
            ],
            "answer": 2
      },
      {
            "question": "What does the passage say about time commitment?",
            "options": [
                  "You must volunteer full-time",
                  "Any contribution makes a difference",
                  "You need to volunteer every day",
                  "Only weekends count"
            ],
            "answer": 1
      }
]
    },
    {
      passage: "Sleep is essential for our physical and mental health. Adults typically need seven to nine hours of sleep per night. During sleep, the brain processes information and forms memories. Lack of sleep can lead to poor concentration, weakened immunity, and mood changes. Creating a bedtime routine, avoiding screens before sleep, and keeping the bedroom cool and dark can help improve sleep quality. Regular exercise also contributes to better sleep, though it should be done several hours before bedtime.",
      questions: [
      {
            "question": "How many hours of sleep do adults typically need?",
            "options": [
                  "Four to five",
                  "Five to six",
                  "Seven to nine",
                  "Ten to twelve"
            ],
            "answer": 2
      },
      {
            "question": "What happens during sleep according to the passage?",
            "options": [
                  "Nothing important",
                  "The brain processes information and forms memories",
                  "The body stops functioning",
                  "Muscles grow rapidly"
            ],
            "answer": 1
      },
      {
            "question": "What can lack of sleep lead to?",
            "options": [
                  "Better memory",
                  "Poor concentration and weakened immunity",
                  "Increased energy",
                  "Weight loss"
            ],
            "answer": 1
      },
      {
            "question": "What can help improve sleep quality?",
            "options": [
                  "Using screens before bed",
                  "A bedtime routine and cool dark bedroom",
                  "Exercising right before sleep",
                  "Drinking coffee"
            ],
            "answer": 1
      }
]
    },
    {
      passage: "Online learning has become increasingly popular in recent years. It offers flexibility that traditional classrooms cannot match. Students can learn at their own pace and access materials from anywhere in the world. However, online learning also has challenges. Some students miss the social interaction of face-to-face classes. Staying motivated without a teacher present can be difficult. Technical issues like poor internet connection can also disrupt learning. The best approach may be a combination of online and in-person learning.",
      questions: [
      {
            "question": "What advantage does online learning offer?",
            "options": [
                  "It is always free",
                  "Flexibility",
                  "No homework",
                  "Guaranteed success"
            ],
            "answer": 1
      },
      {
            "question": "What is a challenge of online learning mentioned?",
            "options": [
                  "Too many teachers",
                  "Missing social interaction",
                  "Too much homework",
                  "Books are too heavy"
            ],
            "answer": 1
      },
      {
            "question": "What can disrupt online learning?",
            "options": [
                  "Good weather",
                  "Poor internet connection",
                  "Having too many friends",
                  "Too much sleep"
            ],
            "answer": 1
      },
      {
            "question": "What does the passage suggest as the best approach?",
            "options": [
                  "Only online learning",
                  "Only classroom learning",
                  "A combination of both",
                  "No learning at all"
            ],
            "answer": 2
      }
]
    },
  ],
  hard: [
    {
      passage: "Artificial intelligence is reshaping industries across the globe at an unprecedented pace. In healthcare, AI algorithms can analyze medical images with accuracy that rivals or exceeds that of human specialists. Self-driving vehicles promise to revolutionize transportation, potentially reducing accidents caused by human error. In finance, AI-powered trading systems can process vast amounts of data to make split-second decisions. However, the rapid advancement of AI raises important ethical questions. Concerns about job displacement, algorithmic bias, and the concentration of power in tech companies demand careful consideration. Striking a balance between innovation and regulation will be crucial as we navigate this technological frontier.",
      questions: [
      {
            "question": "How does AI compare to human specialists in analyzing medical images?",
            "options": [
                  "It is always worse",
                  "It can rival or exceed human accuracy",
                  "It cannot analyze images",
                  "It is the same as random guessing"
            ],
            "answer": 1
      },
      {
            "question": "What ethical concern is NOT mentioned in the passage?",
            "options": [
                  "Job displacement",
                  "Algorithmic bias",
                  "Climate change",
                  "Concentration of power"
            ],
            "answer": 2
      },
      {
            "question": "What does the passage suggest is crucial for the future?",
            "options": [
                  "Stopping AI development",
                  "Balancing innovation and regulation",
                  "Giving AI complete control",
                  "Banning AI in healthcare"
            ],
            "answer": 1
      },
      {
            "question": "What is the main idea of the passage?",
            "options": [
                  "AI is only useful in healthcare",
                  "AI is reshaping industries but raises ethical concerns",
                  "AI should be banned",
                  "AI is not advancing quickly"
            ],
            "answer": 1
      }
]
    },
    {
      passage: "The Renaissance, which spanned roughly from the 14th to the 17th century, was a period of cultural rebirth in Europe. Originating in Italy, it marked a transition from the medieval period to the modern era. Key figures such as Leonardo da Vinci, Michelangelo, and Galileo made groundbreaking contributions to art, science, and philosophy. The invention of the printing press by Gutenberg around 1440 democratized knowledge, making books accessible to a broader audience. This period also saw the Protestant Reformation, which fundamentally altered the religious landscape of Europe. The legacy of the Renaissance continues to influence Western thought and culture to this day.",
      questions: [
      {
            "question": "When did the Renaissance roughly take place?",
            "options": [
                  "10th to 13th century",
                  "14th to 17th century",
                  "18th to 19th century",
                  "5th to 8th century"
            ],
            "answer": 1
      },
      {
            "question": "Where did the Renaissance originate?",
            "options": [
                  "France",
                  "England",
                  "Italy",
                  "Germany"
            ],
            "answer": 2
      },
      {
            "question": "What did the printing press help achieve?",
            "options": [
                  "Made books accessible to more people",
                  "Created new art forms",
                  "Ended all wars",
                  "Started the Renaissance"
            ],
            "answer": 0
      },
      {
            "question": "What religious event is mentioned in the passage?",
            "options": [
                  "The Crusades",
                  "The Protestant Reformation",
                  "The Great Schism",
                  "The Enlightenment"
            ],
            "answer": 1
      }
]
    },
    {
      passage: "Quantum computing represents a paradigm shift in computational capability. Unlike classical computers that use bits representing either 0 or 1, quantum computers use qubits that can exist in multiple states simultaneously through a phenomenon called superposition. This allows quantum computers to process vast amounts of information in parallel. Another key concept is entanglement, where two qubits become linked so that the state of one instantly influences the other, regardless of distance. While still in its early stages, quantum computing has the potential to revolutionize fields such as cryptography, drug discovery, and materials science. Major tech companies and governments are investing billions in quantum research.",
      questions: [
      {
            "question": "What is the difference between bits and qubits?",
            "options": [
                  "Bits are faster",
                  "Qubits can exist in multiple states simultaneously",
                  "Bits can be in multiple states",
                  "There is no difference"
            ],
            "answer": 1
      },
      {
            "question": "What is entanglement?",
            "options": [
                  "A type of error correction",
                  "When qubits become linked and influence each other",
                  "A quantum algorithm",
                  "A way to cool quantum computers"
            ],
            "answer": 1
      },
      {
            "question": "Which field is NOT mentioned as potentially benefiting from quantum computing?",
            "options": [
                  "Cryptography",
                  "Drug discovery",
                  "Agriculture",
                  "Materials science"
            ],
            "answer": 2
      },
      {
            "question": "What does the passage suggest about the current state of quantum computing?",
            "options": [
                  "It is fully mature",
                  "It is in its early stages",
                  "It has failed",
                  "It is being abandoned"
            ],
            "answer": 1
      }
]
    },
    {
      passage: "The concept of universal basic income has gained significant attention in recent years. Proponents argue that providing all citizens with a regular, unconditional sum of money would eliminate poverty, reduce inequality, and give people the freedom to pursue education or entrepreneurship. Critics, however, raise concerns about the cost and potential disincentive to work. Pilot programs have been conducted in countries like Finland and Kenya, with mixed results. Some studies show improvements in mental health and well-being among recipients, while others suggest minimal impact on employment rates. The debate continues as automation threatens to displace millions of jobs in the coming decades.",
      questions: [
      {
            "question": "What is universal basic income?",
            "options": [
                  "A tax on the wealthy",
                  "A regular unconditional payment to all citizens",
                  "A government loan program",
                  "A food assistance program"
            ],
            "answer": 1
      },
      {
            "question": "What concern do critics raise?",
            "options": [
                  "It is too complicated to implement",
                  "It might discourage people from working",
                  "It helps too many people",
                  "It is only for the elderly"
            ],
            "answer": 1
      },
      {
            "question": "What have pilot programs shown?",
            "options": [
                  "Complete failure",
                  "Only negative results",
                  "Mixed results with some improvements in well-being",
                  "Universal success"
            ],
            "answer": 2
      },
      {
            "question": "Why is this debate becoming more relevant now?",
            "options": [
                  "Population decline",
                  "Automation threatening jobs",
                  "Climate change",
                  "War and conflict"
            ],
            "answer": 1
      }
]
    },
    {
      passage: "Neuroscience has revealed that the human brain is far more adaptable than previously thought. This concept, known as neuroplasticity, suggests that the brain can reorganize itself by forming new neural connections throughout life. This discovery has profound implications for recovery from brain injuries, learning new skills, and treating mental health conditions. Research has shown that activities like learning a musical instrument, practicing meditation, and engaging in physical exercise can promote positive brain changes. Conversely, chronic stress and social isolation can have detrimental effects on brain structure and function. Understanding neuroplasticity offers hope for developing more effective educational methods and therapeutic interventions.",
      questions: [
      {
            "question": "What is neuroplasticity?",
            "options": [
                  "A brain disease",
                  "The brain's ability to reorganize itself",
                  "A type of brain surgery",
                  "A psychological theory"
            ],
            "answer": 1
      },
      {
            "question": "Which activity can promote positive brain changes?",
            "options": [
                  "Watching television",
                  "Learning a musical instrument",
                  "Sleeping all day",
                  "Avoiding social contact"
            ],
            "answer": 1
      },
      {
            "question": "What can have detrimental effects on the brain?",
            "options": [
                  "Exercise",
                  "Meditation",
                  "Chronic stress and social isolation",
                  "Reading books"
            ],
            "answer": 2
      },
      {
            "question": "What does understanding neuroplasticity offer hope for?",
            "options": [
                  "Eliminating all diseases",
                  "More effective educational methods and therapy",
                  "Brain transplants",
                  "Mind reading"
            ],
            "answer": 1
      }
]
    },
  ]
};

var extraListeningData = [
  {"sentence": "The early bird catches the worm.", "meaning": "People who wake up early have an advantage."},
  {"sentence": "Practice makes perfect.", "meaning": "Doing something repeatedly improves your skill."},
  {"sentence": "Actions speak louder than words.", "meaning": "What you do is more important than what you say."},
  {"sentence": "Knowledge is power.", "meaning": "Having information gives you an advantage."},
  {"sentence": "Time flies when you are having fun.", "meaning": "Enjoyable moments seem to pass quickly."},
  {"sentence": "Better late than never.", "meaning": "It is better to do something late than not at all."},
  {"sentence": "Two heads are better than one.", "meaning": "Working together is more effective than working alone."},
  {"sentence": "The weather is beautiful today.", "meaning": "The conditions outside are pleasant."},
  {"sentence": "Could you please pass the salt?", "meaning": "A polite request to hand over the salt."},
  {"sentence": "I am looking for a book about history.", "meaning": "The speaker wants to find a history book."},
  {"sentence": "She has been studying English for three years.", "meaning": "The duration of her English studies is three years."},
  {"sentence": "The train leaves at half past nine.", "meaning": "The departure time is nine thirty."},
  {"sentence": "Would you like something to drink?", "meaning": "An offer to get a beverage."},
  {"sentence": "I usually go jogging in the morning.", "meaning": "The speaker runs regularly in the early part of the day."},
  {"sentence": "The restaurant is next to the bank.", "meaning": "Describing the location of the restaurant."},
  {"sentence": "He is taller than his older brother.", "meaning": "Comparing the heights of two siblings."},
  {"sentence": "We should protect the environment for future generations.", "meaning": "Environmental conservation is important."},
  {"sentence": "The concert was absolutely fantastic.", "meaning": "The musical performance was excellent."},
  {"sentence": "I need to make an appointment with the doctor.", "meaning": "The speaker wants to schedule a medical visit."},
  {"sentence": "Learning a new language takes patience and dedication.", "meaning": "Language learning requires consistent effort."},
  {"sentence": "The children were playing happily in the garden.", "meaning": "Kids were enjoying themselves outdoors."},
  {"sentence": "She recommended a really interesting novel.", "meaning": "She suggested a book that is worth reading."},
  {"sentence": "The meeting has been postponed until next Monday.", "meaning": "The meeting was rescheduled to a later date."},
  {"sentence": "He apologized for being late to the interview.", "meaning": "He said sorry for his tardiness."},
  {"sentence": "The museum opens at ten and closes at six.", "meaning": "The operating hours of the museum."},
  {"sentence": "I have never seen such a beautiful sunset before.", "meaning": "This is the most impressive sunset the speaker has witnessed."},
  {"sentence": "They decided to move to a bigger apartment.", "meaning": "They chose to relocate to more spacious housing."},
  {"sentence": "Please remember to bring your passport.", "meaning": "A reminder to carry identification documents."},
  {"sentence": "The project was completed ahead of schedule.", "meaning": "The work finished earlier than planned."},
  {"sentence": "She explained the problem clearly and patiently.", "meaning": "She communicated the issue in an understandable way."},
];

var extraGrammarRefSections = [
  {
  "title": "连词 (Conjunctions)",
  "content": "## 连词 (Conjunctions)\n\n连词用于连接词、短语、从句或句子。\n\n### 并列连词 (FANBOYS)\n- **for**: 补充原因 - \"I stayed home, for it was raining.\"\n- **and**: 并列添加 - \"She likes tea and coffee.\"\n- **nor**: 否定并列 - \"He neither smokes nor drinks.\"\n- **but**: 表示转折 - \"She is old but energetic.\"\n- **or**: 表示选择 - \"Would you like tea or coffee?\"\n- **yet**: 表示转折 - \"He was tired yet happy.\"\n- **so**: 表示结果 - \"It was late, so we went home.\"\n\n### 从属连词\n- **after**: \"After we ate, we went for a walk.\"\n- **although**: \"Although it rained, we enjoyed the trip.\"\n- **because**: \"I stayed home because I was sick.\"\n- **before**: \"Finish your work before you play.\"\n- **if**: \"If it rains, we will stay inside.\"\n- **since**: \"Since you are here, help me please.\"\n- **unless**: \"I will not go unless you come too.\"\n- **until**: \"Wait here until I return.\"\n- **when**: \"When I was young, I loved cartoons.\"\n- **while**: \"While she cooked, he cleaned.\""
},
  {
  "title": "时间与地点介词 (Prepositions of Time and Place)",
  "content": "## 时间与地点介词 (Prepositions of Time and Place)\n\n介词用于表示时间和地点关系，是最容易混淆的词类之一。\n\n### 时间介词\n- **at**: 具体时刻 - \"at 5 o'clock\", \"at noon\", \"at midnight\"\n- **on**: 具体日期/星期 - \"on Monday\", \"on July 4th\", \"on my birthday\"\n- **in**: 月份、年份、季节 - \"in January\", \"in 2024\", \"in summer\"\n- **during**: 贯穿某段时间 - \"during the movie\"\n- **for**: 持续多久 - \"for three hours\", \"for a week\"\n- **since**: 自某时起 - \"since 2010\", \"since yesterday\"\n- **until/till**: 直到某时 - \"until tomorrow\"\n- **by**: 不迟于 - \"by next Friday\"\n\n### 地点介词\n- **at**: 具体点位 - \"at the bus stop\", \"at home\"\n- **on**: 表面之上 - \"on the table\", \"on the wall\"\n- **in**: 封闭空间内 - \"in the room\", \"in the box\"\n- **between**: 两者之间 - \"between the buildings\"\n- **among**: 三者以上之中 - \"among the trees\"\n- **next to/beside**: 在旁边 - \"next to the bank\"\n- **behind**: 在后面 - \"behind the house\"\n- **in front of**: 在前面 - \"in front of the school\"\n- **above**: 高于（正上方不接触） - \"above the door\"\n- **below**: 低于（下方） - \"below the window\""
},
  {
  "title": "标点符号 (Punctuation)",
  "content": "## 标点符号 (Punctuation)\n\n英语标点的用法与中文有不少差异，写作时需特别注意。\n\n### 句号 (.)\n用于陈述句末尾。\n例：\"The cat sat on the mat.\"\n\n### 逗号 (,)\n用于分隔并列成分、从句，或表示停顿。\n例：\"I bought apples, bananas, and oranges.\"\n\n### 问号 (?)\n用于疑问句末尾。\n例：\"Where are you going?\"\n\n### 感叹号 (!)\n表示强烈情感或命令。\n例：\"Watch out!\"\n\n### 冒号 (:)\n用于引出列表或解释说明。\n例：\"There are three colors: red, blue, and green.\"\n\n### 分号 (;)\n连接两个关系紧密的独立分句。\n例：\"It was getting late; we decided to leave.\"\n\n### 撇号 (')\n用于缩写和所有格。\n例：\"don't\"（缩写）、\"Sarah's book\"（所有格）\n\n### 引号 (\" \")\n用于直接引语或标题。\n例：She said, \"I will be there soon.\"\n\n### 连字符 (-)\n连接复合词，或换行时断词。\n例：\"well-known\", \"mother-in-law\"\n\n### 破折号 (--)\n表示强调或语气中断。\n例：\"The answer -- if there is one -- remains unclear.\""
},
  {
  "title": "易混词辨析 (Commonly Confused Words)",
  "content": "## 易混词辨析 (Commonly Confused Words)\n\n以下各组单词拼写或发音相近，但含义和用法不同，是写作和考试中的高频错误点。\n\n### Their / There / They're\n- **their**: 他们的（物主） - \"Their house is big.\"\n- **there**: 那里（地点） - \"The book is over there.\"\n- **they're**: they are 的缩写 - \"They're coming home.\"\n\n### Your / You're\n- **your**: 你的（物主） - \"Your bag is on the table.\"\n- **you're**: you are 的缩写 - \"You're welcome.\"\n\n### Its / It's\n- **its**: 它的（物主） - \"The dog wagged its tail.\"\n- **it's**: it is 的缩写 - \"It's raining.\"\n\n### Affect / Effect\n- **affect**: 动词，影响 - \"The rain affected the crops.\"\n- **effect**: 名词，效果 - \"The effect was noticeable.\"\n\n### Then / Than\n- **then**: 然后（时间） - \"We ate, then we left.\"\n- **than**: 比（比较） - \"She is taller than him.\"\n\n### Accept / Except\n- **accept**: 接受 - \"I accept your offer.\"\n- **except**: 除……之外 - \"Everyone came except John.\"\n\n### Advice / Advise\n- **advice**: 名词，建议 - \"She gave me good advice.\"\n- **advise**: 动词，劝告 - \"I advise you to study hard.\"\n\n### Lose / Loose\n- **lose**: 动词，丢失 - \"Do not lose your keys.\"\n- **loose**: 形容词，宽松的 - \"The shirt is too loose.\""
},
  {
  "title": "构词法 (Word Formation)",
  "content": "## 构词法 (Word Formation)\n\n掌握前缀和后缀可以推断生词含义，是扩大词汇量的重要方法。\n\n### 前缀\n前缀加在词首，改变词义。\n- **un-**: 不、非 - unhappy, unusual\n- **re-**: 再次 - rewrite, rebuild\n- **dis-**: 不、相反 - disagree, disappear\n- **pre-**: 预先 - preview, predict\n- **mis-**: 错误 - misunderstand, misspell\n- **over-**: 过度 - overwork, overcrowded\n- **under-**: 不足 - underestimate, underpaid\n- **inter-**: 之间 - international, interact\n\n### 后缀\n后缀加在词尾，改变词性。\n\n名词后缀：\n- **-tion**: education, information\n- **-ment**: development, agreement\n- **-ness**: happiness, darkness\n- **-ity**: ability, possibility\n- **-er/-or**: teacher, actor\n\n形容词后缀：\n- **-ful**: beautiful, helpful\n- **-less**: hopeless, careless\n- **-ous**: dangerous, famous\n- **-ive**: active, creative\n- **-able/-ible**: comfortable, possible\n\n副词后缀：\n- **-ly**: quickly, happily, carefully\n\n动词后缀：\n- **-ize**: realize, organize\n- **-fy**: simplify, identify\n- **-en**: widen, strengthen"
},
];

var extraLevelTestQuestions = [
  {
  "section": "Grammar",
  "question": "Which sentence uses the correct article?",
  "options": [
    "She is a honest woman.",
    "She is an honest woman.",
    "She is the honest woman.",
    "She is honest woman."
  ],
  "answer": 1
},
  {
  "section": "Grammar",
  "question": "Choose the correct passive form: \"Someone stole my wallet.\"",
  "options": [
    "My wallet is stolen.",
    "My wallet was stolen.",
    "My wallet has stolen.",
    "My wallet steals."
  ],
  "answer": 1
},
  {
  "section": "Grammar",
  "question": "Which sentence uses the subjunctive correctly?",
  "options": [
    "If I was you, I would go.",
    "If I were you, I would go.",
    "If I am you, I would go.",
    "If I be you, I would go."
  ],
  "answer": 1
},
  {
  "section": "Grammar",
  "question": "Identify the correct relative clause usage:",
  "options": [
    "The man which called you is here.",
    "The man who called you is here.",
    "The man what called you is here.",
    "The man where called you is here."
  ],
  "answer": 1
},
  {
  "section": "Vocabulary",
  "question": "What does \"meticulous\" mean?",
  "options": [
    "Careless and sloppy",
    "Extremely careful and precise",
    "Quick and efficient",
    "Slow and lazy"
  ],
  "answer": 1
},
  {
  "section": "Vocabulary",
  "question": "Choose the word that best completes: \"The scientist made a ___ discovery.\"",
  "options": [
    "groundbreaking",
    "groundbreaked",
    "groundbreaks",
    "groundbreakingly"
  ],
  "answer": 0
},
  {
  "section": "Vocabulary",
  "question": "What is the meaning of \"inevitable\"?",
  "options": [
    "Avoidable",
    "Certain to happen",
    "Impossible",
    "Unlikely"
  ],
  "answer": 1
},
  {
  "section": "Vocabulary",
  "question": "Which word is a synonym for \"abundant\"?",
  "options": [
    "Scarce",
    "Plentiful",
    "Minimal",
    "Rare"
  ],
  "answer": 1
},
  {
  "section": "Reading",
  "question": "In the sentence \"She could not fathom his reasoning,\" what does \"fathom\" mean?",
  "options": [
    "To measure depth",
    "To understand",
    "To disagree with",
    "To ignore"
  ],
  "answer": 1
},
  {
  "section": "Reading",
  "question": "\"Despite the inclement weather, they proceeded with the event.\" What does \"inclement\" mean?",
  "options": [
    "Pleasant",
    "Severe or harsh",
    "Warm and sunny",
    "Mild"
  ],
  "answer": 1
},
  {
  "section": "Reading",
  "question": "\"The company decided to amalgamate two departments.\" What does \"amalgamate\" mean?",
  "options": [
    "To separate",
    "To combine or unite",
    "To eliminate",
    "To relocate"
  ],
  "answer": 1
},
  {
  "section": "Reading",
  "question": "\"His laconic response surprised everyone.\" What does \"laconic\" mean?",
  "options": [
    "Very long",
    "Using few words",
    "Emotional",
    "Confusing"
  ],
  "answer": 1
},
  {
  "section": "Grammar",
  "question": "Choose the correct sentence:",
  "options": [
    "Each of the students have a book.",
    "Each of the students has a book.",
    "Each of the student has a book.",
    "Each of the student have a book."
  ],
  "answer": 1
},
  {
  "section": "Grammar",
  "question": "What type of conditional is: \"If I had studied, I would have passed.\"",
  "options": [
    "Zero conditional",
    "First conditional",
    "Second conditional",
    "Third conditional"
  ],
  "answer": 3
},
  {
  "section": "Grammar",
  "question": "Which is the correct reported speech for: \"I am tired,\" she said.",
  "options": [
    "She said she is tired.",
    "She said she was tired.",
    "She said she has been tired.",
    "She said she were tired."
  ],
  "answer": 1
},
  {
  "section": "Vocabulary",
  "question": "What does \"pragmatic\" mean?",
  "options": [
    "Idealistic",
    "Practical and realistic",
    "Emotional",
    "Theoretical only"
  ],
  "answer": 1
},
  {
  "section": "Vocabulary",
  "question": "Choose the antonym of \"benevolent\":",
  "options": [
    "Generous",
    "Malevolent",
    "Kind",
    "Gentle"
  ],
  "answer": 1
},
  {
  "section": "Vocabulary",
  "question": "What does \"to corroborate\" mean?",
  "options": [
    "To deny",
    "To confirm or support",
    "To argue against",
    "To question"
  ],
  "answer": 1
},
  {
  "section": "Grammar",
  "question": "Identify the correct tag question: \"You are coming, ___?\"",
  "options": [
    "are not you",
    "is not it",
    "are you not",
    "aren't you"
  ],
  "answer": 3
},
  {
  "section": "Grammar",
  "question": "Which sentence correctly uses a gerund?",
  "options": [
    "She enjoys to swim.",
    "She enjoys swimming.",
    "She enjoys swim.",
    "She enjoys to swimming."
  ],
  "answer": 1
},
  {
  "section": "Reading",
  "question": "\"The politician's equivocal answer frustrated the reporters.\" What does \"equivocal\" mean?",
  "options": [
    "Clear and direct",
    "Ambiguous or unclear",
    "Honest and straightforward",
    "Emotional"
  ],
  "answer": 1
},
  {
  "section": "Reading",
  "question": "\"The old building was deemed obsolete.\" What does \"obsolete\" mean?",
  "options": [
    "Brand new",
    "No longer useful or relevant",
    "Very valuable",
    "Beautifully designed"
  ],
  "answer": 1
},
  {
  "section": "Vocabulary",
  "question": "What does \"ubiquitous\" mean?",
  "options": [
    "Rare and unique",
    "Present everywhere",
    "Hidden and unknown",
    "Small and insignificant"
  ],
  "answer": 1
},
  {
  "section": "Grammar",
  "question": "Choose the correct form: \"Neither the teacher nor the students ___ aware of the change.\"",
  "options": [
    "was",
    "were",
    "is",
    "has been"
  ],
  "answer": 1
},
  {
  "section": "Grammar",
  "question": "Which sentence uses inversion correctly?",
  "options": [
    "Never I have seen such beauty.",
    "Never have I seen such beauty.",
    "Never saw I such beauty.",
    "Never such beauty I have seen."
  ],
  "answer": 1
},
  {
  "section": "Reading",
  "question": "\"Her perseverance eventually paid off.\" What does \"perseverance\" mean?",
  "options": [
    "Giving up easily",
    "Persistent determination",
    "Natural talent",
    "Good luck"
  ],
  "answer": 1
},
  {
  "section": "Vocabulary",
  "question": "Choose the correct meaning of \"ameliorate\":",
  "options": [
    "To make worse",
    "To improve or make better",
    "To destroy",
    "To ignore"
  ],
  "answer": 1
},
  {
  "section": "Grammar",
  "question": "What is the correct past perfect form: \"By the time we arrived, the movie ___.\"?",
  "options": [
    "starts",
    "started",
    "had started",
    "has started"
  ],
  "answer": 2
},
  {
  "section": "Reading",
  "question": "\"The results were anomalous.\" What does \"anomalous\" mean?",
  "options": [
    "Normal and expected",
    "Deviating from what is standard",
    "Excellent",
    "Terrible"
  ],
  "answer": 1
},
  {
  "section": "Grammar",
  "question": "Which sentence correctly uses \"whom\"?",
  "options": [
    "Whom is calling?",
    "To whom did you speak?",
    "Whom went to the store?",
    "Whom are you?"
  ],
  "answer": 1
},
];

(function mergeExtraData() {
  if (typeof extraVocabulary !== 'undefined' && extraVocabulary.elementary) {
    if (!vocabularyData.elementary) vocabularyData.elementary = [];
    vocabularyData.elementary = vocabularyData.elementary.concat(extraVocabulary.elementary);
  }
  if (typeof extraPhrasalVerbs !== 'undefined' && typeof phrasalVerbsData !== 'undefined') {
    phrasalVerbsData = phrasalVerbsData.concat(extraPhrasalVerbs);
  }
  if (typeof extraIdioms !== 'undefined' && typeof idiomsData !== 'undefined') {
    idiomsData = idiomsData.concat(extraIdioms);
  }
  if (typeof extraIrregularVerbs !== 'undefined' && typeof irregularVerbs !== 'undefined') {
    irregularVerbs = irregularVerbs.concat(extraIrregularVerbs);
  }
  if (typeof extraDailyQuestions !== 'undefined' && typeof dailyChallengePool !== 'undefined') {
    dailyChallengePool = dailyChallengePool.concat(extraDailyQuestions);
  }
  if (typeof extraWritingPrompts !== 'undefined' && typeof writingPrompts !== 'undefined') {
    writingPrompts = writingPrompts.concat(extraWritingPrompts);
  }
  if (typeof extraReadingPassages !== 'undefined') {
    Object.keys(extraReadingPassages).forEach(function(level) {
      if (readingData[level]) readingData[level] = readingData[level].concat(extraReadingPassages[level]);
    });
  }
  if (typeof extraListeningData !== 'undefined' && typeof listeningData !== 'undefined') {
    listeningData = listeningData.concat(extraListeningData);
  }
  if (typeof extraGrammarRefSections !== 'undefined' && typeof grammarRefData !== 'undefined') {
    grammarRefData = grammarRefData.concat(extraGrammarRefSections);
  }
  if (typeof extraLevelTestQuestions !== 'undefined' && typeof levelTestData !== 'undefined') {
    levelTestData = levelTestData.concat(extraLevelTestQuestions);
  }
})();

/* ===== Password Strength Checker ===== */
function checkPasswordStrength(password) {
  var score = 0;
  if (!password || password.length === 0) return { score: 0, label: '', color: '' };
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;

  var label, color;
  if (score <= 1) { label = '弱'; color = '#ef4444'; }
  else if (score === 2) { label = '一般'; color = '#f59e0b'; }
  else if (score === 3) { label = '中等'; color = '#eab308'; }
  else if (score === 4) { label = '强'; color = '#22c55e'; }
  else { label = '非常强'; color = '#16a34a'; }

  return { score: score, label: label, color: color };
}

function updateStrengthBar(inputId, barId, fillId, textId) {
  var input = document.getElementById(inputId);
  var bar = document.getElementById(barId);
  var fill = document.getElementById(fillId);
  var text = document.getElementById(textId);
  if (!input || !bar || !fill || !text) return;

  input.addEventListener('input', function() {
    var val = this.value;
    if (val.length === 0) {
      bar.style.display = 'none';
      return;
    }
    bar.style.display = '';
    var result = checkPasswordStrength(val);
    fill.style.width = (result.score / 5 * 100) + '%';
    fill.style.background = result.color;
    text.textContent = result.label ? '密码强度: ' + result.label : '';
    text.style.color = result.color;
  });
}

function setupPasswordStrength() {
  updateStrengthBar('regPassword', 'regStrengthBar', 'regStrengthFill', 'regStrengthText');
  updateStrengthBar('newPassword', 'newPwdStrengthBar', 'newPwdStrengthFill', 'newPwdStrengthText');
}

/* ===== Notebook (Wrong Answer Notebook) ===== */
var _notebookCurrentFilter = 'all';

/* 错题云备份（POST /api/notebook/auto-collect）：
 * 登录态且非游客时，把本次判错的题缓冲后节流上报（1s 合并一批）。
 * 服务器错题只是云备份——失败仅 console.warn 静默，绝不影响本地主流程。 */
var _wrongNoteBuffer = [];
var _wrongNoteFlushTimer = null;
function collectWrongNote(record) {
  if (!record || record.correct === true) return;
  if (typeof apiAdapter === 'undefined' || !apiAdapter.isLoggedIn()) return;
  try { if (localStorage.getItem('englishLearnGuestMode') === '1') return; } catch (e) {}
  var r = {
    type: record.type || 'vocabulary',
    question: record.question || record.word || '',
    word: record.word || undefined,
    userAnswer: record.userAnswer != null ? String(record.userAnswer) : '',
    correctAnswer: record.correctAnswer != null ? String(record.correctAnswer) : ''
  };
  if (!r.question) return;
  _wrongNoteBuffer.push(r);
  if (_wrongNoteFlushTimer) return; // 节流：窗口内的错题合并为一次请求
  _wrongNoteFlushTimer = setTimeout(function() {
    _wrongNoteFlushTimer = null;
    var batch = _wrongNoteBuffer.slice();
    _wrongNoteBuffer = [];
    if (batch.length === 0) return;
    apiAdapter.collectWrongAnswers(batch).catch(function(err) {
      console.warn('[Notebook] auto-collect failed（云备份已跳过）:', err && err.message ? err.message : err);
    });
  }, 1000);
}

function renderNotebook() {
  var grid = document.getElementById('notebookGrid');
  var statsEl = document.getElementById('notebookStats');
  if (!grid) return;

  grid.innerHTML = '<p style="color:var(--text-light);grid-column:1/-1;text-align:center;padding:40px;">加载中...</p>';
  if (statsEl) statsEl.innerHTML = '';

  if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn()) {
    var filters = { type: _notebookCurrentFilter !== 'all' ? _notebookCurrentFilter : undefined };
    var showMasteredCb = document.getElementById('showMastered');
    if (showMasteredCb && showMasteredCb.checked) filters.mastered = true;

    apiAdapter.getNotebook(filters).then(function(data) {
      // 后端契约：GET /api/notebook → { notes: [...], total, page }（无 stats 键、无 items 键）
      renderNotebookData(Array.isArray(data && data.notes) ? data.notes : []);
      // 统计区独立接口：GET /api/notebook/stats → { totalNotes, masteredCount, pendingCount, byType }
      if (statsEl) {
        apiAdapter.getNotebookStats().then(function(stats) {
          if (statsEl && stats) {
            statsEl.innerHTML = '<span style="font-size:14px;color:var(--text-light);">共 ' + (stats.totalNotes || 0) +
              ' 条错题，已掌握 ' + (stats.masteredCount || 0) + ' 条，待巩固 ' + (stats.pendingCount || 0) + ' 条</span>';
          }
        }).catch(function() {});
      }
    }).catch(function() {
      renderNotebookLocal();
    });
  } else {
    renderNotebookLocal();
  }

  // Setup filter buttons + 错题本↔背单词联动（一次性绑定；此前每次渲染追加监听 → N 次访问 N 次触发）
  if (!renderNotebook._bound) {
    renderNotebook._bound = true;
    document.querySelectorAll('.notebook-filter').forEach(function(btn) {
      btn.addEventListener('click', function() {
        document.querySelectorAll('.notebook-filter').forEach(function(b) { b.classList.remove('active'); b.classList.remove('btn-primary'); b.classList.add('btn-secondary'); });
        btn.classList.add('active'); btn.classList.remove('btn-secondary'); btn.classList.add('btn-primary');
        _notebookCurrentFilter = btn.getAttribute('data-filter');
        renderNotebook();
      });
    });

    // 错题本↔背单词联动：vocabulary 类型错词收集 → 背单词闪卡重练
    var rwBtn = document.getElementById('reviewWrongWords');
    if (rwBtn) {
      rwBtn.addEventListener('click', function() {
        var wrongWords = {};
        state.questionRecords.forEach(function(r) {
          if (r.type === 'vocabulary' && r.word && !r.correct) wrongWords[r.word] = true;
        });
        var texts = Object.keys(wrongWords);
        if (texts.length === 0) {
          showToast('暂无单词类错题', 'info');
          return;
        }
        var pool = [].concat(
          vocabularyData.beginner || [],
          vocabularyData.intermediate || [],
          vocabularyData.advanced || []
        );
        var set = {};
        texts.forEach(function(t) { set[t] = true; });
        var entries = pool.filter(function(w) { return set[w.word]; });
        if (entries.length === 0) {
          showToast('错词不在当前词库中，暂无法闪卡复习', 'warning');
          return;
        }
        vocabModule.startWithWords(entries, false);
        navigateTo('page-vocabulary');
      });
    }

    var showMasteredCb = document.getElementById('showMastered');
    if (showMasteredCb) {
      showMasteredCb.addEventListener('change', function() { renderNotebook(); });
    }
  }
  updateWrongWordsBadge();
}

/* 错词复习按钮计数（去重 vocabulary 错词数；0 禁用） */
function updateWrongWordsBadge() {
  var btn = document.getElementById('reviewWrongWords');
  if (!btn) return;
  // 只数"仍待巩固"的词：其后已有答对记录的不再计入（重练答对后徽标回落）
  var lastCorrect = {};
  var wrong = {};
  state.questionRecords.forEach(function(r) {
    if (r.type !== 'vocabulary' || !r.word) return;
    if (r.correct) lastCorrect[r.word] = r.timestamp;
    else wrong[r.word] = r.timestamp;
  });
  var n = 0;
  Object.keys(wrong).forEach(function(w) {
    if (!lastCorrect[w] || lastCorrect[w] < wrong[w]) n++;
  });
  btn.textContent = '🔄 背单词模式复习错词 (' + n + ')';
  btn.disabled = n === 0;
}

function renderNotebookLocal() {
  var grid = document.getElementById('notebookGrid');
  var wrongRecords = state.questionRecords.filter(function(r) { return !r.correct; });
  if (_notebookCurrentFilter !== 'all') {
    wrongRecords = wrongRecords.filter(function(r) { return r.type === _notebookCurrentFilter; });
  }

  if (wrongRecords.length === 0) {
    grid.innerHTML = '<p style="color:var(--text-light);grid-column:1/-1;text-align:center;padding:40px;">暂无错题记录，继续加油！</p>';
    return;
  }

  grid.innerHTML = '';
  wrongRecords.slice(0, 50).forEach(function(rec, idx) {
    var card = document.createElement('div');
    card.className = 'notebook-card';
    card.innerHTML =
      '<div class="question-text">' + escapeHtml(rec.question || '题目 ' + (idx + 1)) + '</div>' +
      '<div class="wrong-answer">你的答案: ' + escapeHtml(rec.userAnswer || '-') + '</div>' +
      '<div class="correct-answer">正确答案: ' + escapeHtml(rec.correctAnswer || '-') + '</div>' +
      '<div class="card-actions"><button class="btn btn-sm btn-primary nb-review" data-idx="' + idx + '">复习</button><button class="btn btn-sm btn-success nb-master" data-idx="' + idx + '">已掌握</button></div>';
    grid.appendChild(card);
  });

  grid.querySelectorAll('.nb-review').forEach(function(btn) {
    btn.addEventListener('click', function() {
      showToast('开始复习该题', 'info');
    });
  });
  grid.querySelectorAll('.nb-master').forEach(function(btn) {
    btn.addEventListener('click', function() {
      btn.closest('.notebook-card').style.opacity = '0.5';
      showToast('标记为已掌握', 'success');
    });
  });
}

function renderNotebookData(items) {
  var grid = document.getElementById('notebookGrid');
  // 数组安全守卫：服务器数据/兜底数据均可能是 undefined 或非数组
  if (!Array.isArray(items) || items.length === 0) {
    grid.innerHTML = '<p style="color:var(--text-light);grid-column:1/-1;text-align:center;padding:40px;">暂无错题记录，继续加油！</p>';
    return;
  }
  grid.innerHTML = '';
  items.forEach(function(item) {
    // 后端 note 键：question（题面）、userAnswer（用户答案）、correctAnswer（正确答案）
    var card = document.createElement('div');
    card.className = 'notebook-card';
    card.innerHTML =
      '<div class="question-text">' + escapeHtml(item.question || item.word || item.text || '错题') + '</div>' +
      (item.userAnswer ? '<div class="wrong-answer">你的答案: ' + escapeHtml(item.userAnswer) + '</div>' : '') +
      (item.correctAnswer ? '<div class="correct-answer">正确答案: ' + escapeHtml(item.correctAnswer) + '</div>' : '') +
      '<div class="card-actions"><button class="btn btn-sm btn-primary nb-review" data-id="' + (item.id || '') + '">复习</button><button class="btn btn-sm btn-success nb-master" data-id="' + (item.id || '') + '">已掌握</button></div>';
    grid.appendChild(card);
  });
}

/* ===== Dashboard / Statistics ===== */
var _dashboardDays = 7;

function renderDashboard() {
  if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn()) {
    apiAdapter.getStatsDaily(_dashboardDays).then(function(data) {
      // 后端契约：GET /api/stats/daily → { dailyStats: [{ date, xpEarned, questions, correct, accuracy, wordsLearned }] }
      var rows = Array.isArray(data && data.dailyStats) ? data.dailyStats : [];
      if (rows.length === 0) { renderDashboardLocal(); return; }
      renderDashboardCharts(rows);
      renderDashboardSummary({}); // 先用本地聚合兜底占位，随后 summary 接口返回后覆盖
    }).catch(function() {
      renderDashboardLocal();
    });
    apiAdapter.getStatsSummary().then(function(summary) {
      // 后端契约：GET /api/stats/summary → { totalXP, totalStudyDays, totalQuestions, totalCorrect, avgAccuracy, ... }
      if (summary) renderDashboardSummary(summary);
    }).catch(function() {});
  } else {
    renderDashboardLocal();
  }

  // 一次性绑定（此前每次渲染追加监听 → 点一次 tab 发 N 次请求）
  if (!renderDashboard._bound) {
    renderDashboard._bound = true;
    document.querySelectorAll('.dashboard-range').forEach(function(btn) {
      btn.addEventListener('click', function() {
        document.querySelectorAll('.dashboard-range').forEach(function(b) { b.classList.remove('active'); b.classList.remove('btn-primary'); b.classList.add('btn-secondary'); });
        btn.classList.add('active'); btn.classList.remove('btn-secondary'); btn.classList.add('btn-primary');
        _dashboardDays = parseInt(btn.getAttribute('data-days')) || 7;
        renderDashboard();
      });
    });
  }
}

function renderDashboardSummary(summary) {
  var container = document.getElementById('dashboardSummary');
  if (!container) return;
  // 服务器摘要键对齐：totalXP / totalQuestions / avgAccuracy / totalStudyDays；
  // summary 为空对象时回退本地 state 聚合（兜底口径）
  var totalXP = summary.totalXP || state.xp;
  var totalExercises = summary.totalQuestions || state.questionRecords.length;
  var avgAccuracy = summary.avgAccuracy || (state.questionRecords.length > 0 ? Math.round(state.questionRecords.filter(function(r){return r.correct;}).length / state.questionRecords.length * 100) : 0);
  var studyDaysCount = summary.totalStudyDays || state.studyDays.length;

  container.innerHTML =
    '<div class="summary-card"><div class="value">' + totalXP + '</div><div class="label">总 XP</div></div>' +
    '<div class="summary-card"><div class="value">' + totalExercises + '</div><div class="label">练习数</div></div>' +
    '<div class="summary-card"><div class="value">' + avgAccuracy + '%</div><div class="label">平均正确率</div></div>' +
    '<div class="summary-card"><div class="value">' + studyDaysCount + '</div><div class="label">学习天数</div></div>';
}

/* 本地聚合：从 state.questionRecords 按北京日界聚合每日 {xp, questions, correct}
 * （与后端 stats 的北京日界口径一致：UTC+8 定"今天"；XP 为按模块奖励规则的估算值） */
function beijingDateOfTs(ts) {
  var n = typeof ts === 'number' ? ts : (Date.parse(ts) || 0);
  return new Date(n + 8 * 3600000).toISOString().split('T')[0];
}

function aggregateLocalDaily(days) {
  var byDate = {};
  var today = beijingDateOfTs(Date.now());
  var i, d;
  // 日期骨架（缺日补零，供图表连续展示）
  var dates = [];
  for (i = days - 1; i >= 0; i--) {
    d = new Date(Date.parse(today + 'T00:00:00Z') - i * 86400000).toISOString().split('T')[0];
    dates.push(d);
    byDate[d] = { xp: 0, questions: 0, correct: 0 };
  }
  state.questionRecords.forEach(function(r) {
    var date = r.timestamp ? beijingDateOfTs(r.timestamp) : today;
    if (!byDate[date]) return; // 窗口外
    byDate[date].questions++;
    if (r.correct) byDate[date].correct++;
    // XP 估算：记录本身不带 xp 字段，按各模块的已知奖励规则回推
    // （vocabulary 10/题，listening/reading/grammar 按 score 估算；估算值供趋势参考）
    if (r.correct && !r.xp) {
      if (r.type === 'vocabulary') byDate[date].xp += 10;
      else if (r.type === 'listening' || r.type === 'grammar') byDate[date].xp += 8;
      else if (r.type === 'reading') byDate[date].xp += 12;
      else byDate[date].xp += 5;
    }
  });
  return dates.map(function(date) {
    var v = byDate[date];
    return {
      date: date,
      xp: v.xp,
      questions: v.questions,
      accuracy: v.questions > 0 ? Math.round(v.correct / v.questions * 100) : null
    };
  });
}

/* 本周 vs 上周对比卡（北京周界：以今天往前 7 天 vs 8-14 天） */
function weeklyComparison() {
  var cur = aggregateLocalDaily(7);
  var prev = aggregateLocalDaily(14).slice(0, 7);
  function sum(rows, key) {
    var t = 0;
    rows.forEach(function(r) { t += (r[key] || 0); });
    return t;
  }
  var curQ = sum(cur, 'questions'), prevQ = sum(prev, 'questions');
  var curXp = sum(cur, 'xp'), prevXp = sum(prev, 'xp');
  var curAccRows = cur.filter(function(r) { return r.accuracy !== null; });
  var curAcc = curAccRows.length ? Math.round(curAccRows.reduce(function(s, r) { return s + r.accuracy; }, 0) / curAccRows.length) : 0;
  var pct = function(a, b) {
    if (b === 0) return a > 0 ? '+100' : '0';
    return (a >= b ? '+' : '') + Math.round((a - b) / b * 100);
  };
  return {
    curQuestions: curQ, prevQuestions: prevQ, questionsDiff: pct(curQ, prevQ),
    curXp: curXp, prevXp: prevXp, xpDiff: pct(curXp, prevXp),
    curAccuracy: curAcc,
    studyDays: cur.filter(function(r) { return r.questions > 0; }).length
  };
}

function renderDashboardLocal() {
  renderDashboardSummary({});
  // 真实数据图表（原 generateMockTrend 假数据替换）：本地聚合 state.questionRecords
  var rows = aggregateLocalDaily(_dashboardDays);
  var xpData = rows.map(function(r) { return r.xp; });
  var accData = rows.map(function(r) { return r.accuracy === null ? 0 : r.accuracy; });
  drawLineChart('xpTrendChart', xpData, '#4f46e5', 'XP');
  drawLineChart('accuracyTrendChart', accData, '#10b981', '%');
  renderWeeklyReport();
  renderHeatmap();
}

/* 本周学习报告卡（dashboard 摘要卡下方）：本周 vs 上周对比 */
function renderWeeklyReport() {
  var container = document.getElementById('weeklyReport');
  if (!container) return;
  var w = weeklyComparison();
  var arrow = function(v) { return v.charAt(0) === '+' ? '📈' : (parseInt(v, 10) < 0 ? '📉' : '➖'); };
  container.innerHTML =
    '<div style="grid-column:1/-1;background:linear-gradient(135deg,#eff6ff,#f0fdfa);border:1px solid #bfdbfe;border-radius:12px;padding:16px 20px;">' +
    '<div style="font-weight:700;margin-bottom:10px;color:#1e40af;">📋 本周学习报告 <span style="font-weight:400;font-size:12px;color:#64748b;">（对比上周）</span></div>' +
    '<div style="display:flex;gap:24px;flex-wrap:wrap;font-size:14px;color:#334155;line-height:1.8;">' +
    '<span>练习 <b>' + w.curQuestions + '</b> 次 ' + arrow(w.questionsDiff) + w.questionsDiff + '%</span>' +
    '<span>XP（估）<b>' + w.curXp + '</b> ' + arrow(w.xpDiff) + w.xpDiff + '%</span>' +
    '<span>平均正确率 <b>' + w.curAccuracy + '%</b></span>' +
    '<span>学习 <b>' + w.studyDays + '</b>/7 天</span>' +
    '</div>' +
    (w.curQuestions === 0 ? '<div style="font-size:13px;color:#64748b;margin-top:6px;">本周还没开始练习——从首页的今日推荐挑一个开始吧！</div>' : '') +
    '</div>';
}

function renderDashboardCharts(dailyData) {
  if (!Array.isArray(dailyData) || dailyData.length === 0) { renderDashboardLocal(); return; }
  // 服务器日统计字段：xpEarned（XP 图）/ accuracy（正确率图）；date 为北京日界
  var xpData = dailyData.map(function(d) { return d.xpEarned || 0; });
  var accData = dailyData.map(function(d) { return d.accuracy || 0; });
  drawLineChart('xpTrendChart', xpData, '#4f46e5', 'XP');
  drawLineChart('accuracyTrendChart', accData, '#10b981', '%');
  renderWeeklyReport(); // 对比卡用本地 state 聚合即可，与服务器图表并行展示
  renderHeatmap();
}

function drawLineChart(canvasId, data, color, unit) {
  var canvas = document.getElementById(canvasId);
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  var w = canvas.width = canvas.offsetWidth * 2;
  var h = canvas.height = canvas.offsetHeight * 2;
  ctx.clearRect(0, 0, w, h);

  if (!data || data.length < 2) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('数据不足', w/2, h/2);
    return;
  }

  var pad = 50;
  var maxVal = Math.max.apply(null, data) * 1.1 || 100;
  var minVal = 0;
  var chartW = w - pad * 2;
  var chartH = h - pad * 2;

  // Grid lines
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  for (var i = 0; i <= 4; i++) {
    var y = pad + (chartH / 4) * i;
    ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(w - pad, y); ctx.stroke();
    ctx.fillStyle = '#94a3b8'; ctx.font = '20px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(Math.round(maxVal - (maxVal / 4) * i), pad - 8, y + 6);
  }

  // Line
  var stepX = chartW / (data.length - 1);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  data.forEach(function(val, i) {
    var x = pad + stepX * i;
    var y = pad + chartH - ((val - minVal) / (maxVal - minVal)) * chartH;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // Dots
  data.forEach(function(val, i) {
    var x = pad + stepX * i;
    var y = pad + chartH - ((val - minVal) / (maxVal - minVal)) * chartH;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  });
}

function generateMockTrend(days, min, max) {
  var arr = [];
  for (var i = 0; i < days; i++) {
    arr.push(Math.floor(Math.random() * (max - min) + min));
  }
  return arr;
}

function renderHeatmap() {
  var container = document.getElementById('studyHeatmap');
  if (!container) return;
  container.innerHTML = '';
  for (var i = 179; i >= 0; i--) {
    var dateStr = beijingDateOfTs(Date.now() - i * 86400000); // 北京日界，与 studyDays 写入口径一致
    var studied = state.studyDays.some(function(d) { return d === dateStr; });
    var cell = document.createElement('div');
    cell.className = 'heatmap-cell' + (studied ? ' level-' + (Math.floor(Math.random() * 4) + 1) : '');
    cell.title = dateStr;
    container.appendChild(cell);
  }
}

/* ===== Study Plan ===== */
function renderStudyPlan() {
  var templatesContainer = document.getElementById('planTemplates');
  var customForm = document.getElementById('planCustomForm');
  var activePlanDiv = document.getElementById('activePlan');

  // 绑定段一次性执行（按钮为静态 DOM；此前每次渲染追加监听 → 点一次建 N 条重复计划）
  if (!renderStudyPlan._bound) {
    renderStudyPlan._bound = true;
    // Template cards
    document.querySelectorAll('.plan-template-card').forEach(function(card) {
      card.addEventListener('click', function() {
        var type = this.getAttribute('data-type');
        if (type === 'custom') {
          if (customForm) customForm.style.display = '';
          if (templatesContainer) templatesContainer.style.display = 'none';
          if (activePlanDiv) activePlanDiv.style.display = 'none';
        } else {
          createPlanFromTemplate(type);
        }
      });
    });

    // Custom plan form
    var createBtn = document.getElementById('createCustomPlan');
    if (createBtn) {
      createBtn.addEventListener('click', function() {
        var name = document.getElementById('planName').value.trim() || '我的学习计划';
        var target = parseInt(document.getElementById('planTarget').value) || 100;
        var days = parseInt(document.getElementById('planDays').value) || 30;
        if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn()) {
          apiAdapter.createPlan(buildPlanPayload(name, 'custom', 'xp', target, days, 'custom')).then(function(data) {
            showToast('计划创建成功！', 'success');
            showActivePlan(name, target, days, data && data.id);
          }).catch(function(err) {
            // 修复"假成功"：创建失败必须报错，而不是静默展示一个本地假计划
            showToast('计划创建失败: ' + (err && err.message ? err.message : '未知错误'), 'error');
          });
        } else {
          showActivePlan(name, target, days, null);
        }
      });
    }

    // Abandon plan
    var abandonBtn = document.getElementById('abandonPlan');
    if (abandonBtn) {
      abandonBtn.addEventListener('click', function() {
        showModal('放弃计划', '<p>确定要放弃当前学习计划吗？</p>', true).then(function(ok) {
          if (ok) {
            if (activePlanDiv) activePlanDiv.style.display = 'none';
            if (templatesContainer) templatesContainer.style.display = '';
            if (customForm) customForm.style.display = 'none';
            showToast('已放弃计划', 'info');
          }
        });
      });
    }
  }

  // Check for existing active plan
  if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn()) {
    apiAdapter.getPlans().then(function(data) {
      // 后端契约：GET /api/plans → { plans: [{ id, name, planType, targetValue, startDate, endDate, status }] }（无 active 键）
      var plans = Array.isArray(data && data.plans) ? data.plans : [];
      var active = null;
      var i;
      for (i = 0; i < plans.length; i++) {
        if (plans[i] && plans[i].status === 'active') { active = plans[i]; break; }
      }
      if (!active) {
        // 无显式 active 字段时兜底：取第一条非 completed/abandoned 计划
        for (i = 0; i < plans.length; i++) {
          if (plans[i] && plans[i].status !== 'completed' && plans[i].status !== 'abandoned') { active = plans[i]; break; }
        }
      }
      if (active) {
        var targetVal = parseInt(active.targetValue) || 0;
        var remaining = planRemainingDays(active);
        showActivePlan(active.name, targetVal, remaining, active.id);
      }
    }).catch(function() {});
  }
}

/* 由结束日期推算剩余天数（北京日界口径；endDate 为今天+days，故不加 1）；无 endDate 时回退计划原天数 */
function planRemainingDays(plan) {
  var end = plan && plan.endDate ? Date.parse(plan.endDate) : NaN;
  if (isNaN(end)) return parseInt(plan && plan.days) || 30;
  var todayUtc = Date.parse(beijingDateOfTs(Date.now()) + 'T00:00:00Z');
  return Math.max(1, Math.round((end - todayUtc) / 86400000));
}

/* 学习计划创建载荷：后端校验要求 planType/targetMetric/targetValue/startDate/endDate
 * （camelCase 与 snake_case 均可，两套键都带上最稳）；日期用北京日界。 */
function buildPlanPayload(name, planType, targetMetric, targetValue, days, sourceType) {
  var startDate = beijingDateOfTs(Date.now());
  var endDate = beijingDateOfTs(Date.now() + (parseInt(days) || 30) * 86400000);
  return {
    name: name,
    planType: planType, plan_type: planType,
    targetMetric: targetMetric, target_metric: targetMetric,
    targetValue: targetValue, target_value: targetValue,
    startDate: startDate, start_date: startDate,
    endDate: endDate, end_date: endDate,
    days: days,
    type: sourceType
  };
}

function createPlanFromTemplate(type) {
  var planInfo = {
    vocab_30: { name: '30天词汇冲刺', target: 300, days: 30, planType: 'vocabulary', metric: 'xp' },
    grammar_14: { name: '14天语法强化', target: 280, days: 14, planType: 'grammar', metric: 'grammar_correct' },
    daily_21: { name: '21天学习习惯', target: 210, days: 21, planType: 'daily', metric: 'xp' }
  };
  var info = planInfo[type] || { name: '自定义计划', target: 100, days: 30, planType: 'custom', metric: 'xp' };

  if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn()) {
    apiAdapter.createPlan(buildPlanPayload(info.name, info.planType, info.metric, info.target, info.days, type)).then(function(data) {
      showToast('计划创建成功！', 'success');
      showActivePlan(info.name, info.target, info.days, data && data.id);
    }).catch(function(err) {
      // 修复"假成功"：创建失败必须报错并停留在模板列表，而不是静默展示假计划
      showToast('计划创建失败: ' + (err && err.message ? err.message : '未知错误'), 'error');
    });
  } else {
    showActivePlan(info.name, info.target, info.days, null);
  }
}

function showActivePlan(name, target, days, planId) {
  var templatesContainer = document.getElementById('planTemplates');
  var customForm = document.getElementById('planCustomForm');
  var activePlanDiv = document.getElementById('activePlan');

  if (templatesContainer) templatesContainer.style.display = 'none';
  if (customForm) customForm.style.display = 'none';
  if (activePlanDiv) activePlanDiv.style.display = '';

  var nameEl = document.getElementById('activePlanName');
  var progressEl = document.getElementById('planProgressRing');
  var textEl = document.getElementById('planProgressText');

  if (nameEl) nameEl.textContent = name;
  if (progressEl) progressEl.innerHTML = '<svg width="120" height="120" viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="#e2e8f0" stroke-width="8"/><circle cx="60" cy="60" r="52" fill="none" stroke="#4f46e5" stroke-width="8" stroke-dasharray="327" stroke-dashoffset="245" stroke-linecap="round" transform="rotate(-90 60 60)"/></svg><div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-weight:700;font-size:20px;color:#4f46e5;">25%</div>';

  if (textEl) textEl.textContent = '目标: ' + target + ' XP | 剩余: ' + days + ' 天';
}

/* ===== Leaderboard ===== */
var _leaderboardPeriod = 'weekly';

function renderLeaderboard() {
  var listEl = document.getElementById('leaderboardList');
  if (!listEl) return;
  listEl.innerHTML = '<p style="color:var(--text-light);text-align:center;padding:40px;">加载中...</p>';

  if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn()) {
    apiAdapter.getLeaderboard(_leaderboardPeriod).then(function(data) {
      // 后端契约：GET /api/leaderboard?type= → { type, leaders: [...], myRank, isAnonymous }（无 ranks 键）
      renderLeaderboardList(Array.isArray(data && data.leaders) ? data.leaders : []);
    }).catch(function(err) {
      // mock 兜底降级：先 warn 再渲染，容器顶部标注"示例数据"，用户可分辨真假
      console.warn('[Leaderboard] server load failed, falling back to mock:', err && err.message ? err.message : err);
      renderLeaderboardMock();
    });
  } else {
    renderLeaderboardMock();
  }

  // 一次性绑定（同 renderDashboard 累积修复）
  if (!renderLeaderboard._bound) {
    renderLeaderboard._bound = true;
    document.querySelectorAll('.lb-tab').forEach(function(tab) {
      tab.addEventListener('click', function() {
        document.querySelectorAll('.lb-tab').forEach(function(t) { t.classList.remove('active'); t.classList.remove('btn-primary'); t.classList.add('btn-secondary'); });
        tab.classList.add('active'); tab.classList.remove('btn-secondary'); tab.classList.add('btn-primary');
        _leaderboardPeriod = tab.getAttribute('data-period');
        renderLeaderboard();
      });
    });
  }

  var anonCb = document.getElementById('anonymousLB');
  if (anonCb) {
    anonCb.checked = state.anonymousLeaderboard || false;
    anonCb.addEventListener('change', function() {
      state.anonymousLeaderboard = this.checked;
      saveState();
      if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn()) {
        apiAdapter.toggleAnonymousLB(this.checked).catch(function(e) { console.warn('[Leaderboard] privacy toggle failed:', e); });
      }
    });
  }
}

function renderLeaderboardList(ranks, mockNotice) {
  var listEl = document.getElementById('leaderboardList');
  if (!listEl || !Array.isArray(ranks) || ranks.length === 0) { renderLeaderboardMock(); return; }
  listEl.innerHTML = '';

  // mock 兜底标注：让用户能分辨"示例数据"与真实榜单
  if (mockNotice) {
    var note = document.createElement('div');
    note.style.cssText = 'grid-column:1/-1;font-size:12px;color:var(--text-light);text-align:center;padding:6px 0;';
    note.textContent = mockNotice;
    listEl.appendChild(note);
  }

  var currentUser = authModule.getCurrentUser();

  // 后端契约：leader 元素含 rank/username/nickname/avatarEmoji/totalXP/questionsDone/accuracy/isCurrentUser
  // （无 level/streak 字段，对应两列不再展示；详情列改显正确率/完成题数）
  ranks.forEach(function(user, idx) {
    var row = document.createElement('div');
    row.className = 'lb-row' + (user.isCurrentUser || user.username === currentUser ? ' current-user' : '');
    var rankNo = typeof user.rank === 'number' && user.rank > 0 ? user.rank : idx + 1;
    var rankIcon = rankNo === 1 ? '🥇' : rankNo === 2 ? '🥈' : rankNo === 3 ? '🥉' : '#' + rankNo;
    var accuracyPct = typeof user.accuracy === 'number' && !isNaN(user.accuracy) ? Math.round(user.accuracy) : null;
    var detail = accuracyPct !== null ? ('正确率 ' + accuracyPct + '%') : (user.questionsDone ? ('完成 ' + user.questionsDone + ' 题') : '');
    row.innerHTML =
      '<div class="lb-rank">' + rankIcon + '</div>' +
      '<div class="lb-avatar">' + escapeHtml(user.avatarEmoji || '👤') + '</div>' +
      '<div class="lb-info"><div class="lb-name">' + escapeHtml(user.nickname || user.username || '') + '</div>' +
      (detail ? '<div class="lb-detail">' + detail + '</div>' : '') + '</div>' +
      '<div class="lb-xp">' + (user.totalXP || 0) + ' XP</div>';
    listEl.appendChild(row);
  });
}

function renderLeaderboardMock() {
  var listEl = document.getElementById('leaderboardList');
  if (!listEl) return;
  var myName = authModule.getCurrentUser() || '游客';
  var mockUsers = [
    { username: myName, nickname: state.nickname || myName, avatarEmoji: state.avatarEmoji || '👤', totalXP: state.xp, accuracy: null },
    { username: 'Alice', nickname: 'Alice', avatarEmoji: '🎓', totalXP: 2850, accuracy: 92 },
    { username: 'Bob', nickname: 'Bob', avatarEmoji: '🦊', totalXP: 2620, accuracy: 88 },
    { username: 'Carol', nickname: 'Carol', avatarEmoji: '📚', totalXP: 2400, accuracy: 85 },
    { username: 'David', nickname: 'David', avatarEmoji: '⚽', totalXP: 2180, accuracy: 81 },
    { username: 'Eve', nickname: 'Eve', avatarEmoji: '🌟', totalXP: 1950, accuracy: 79 },
    { username: 'Frank', nickname: 'Frank', avatarEmoji: '🎮', totalXP: 1720, accuracy: 76 },
    { username: 'Grace', nickname: 'Grace', avatarEmoji: '🎵', totalXP: 1500, accuracy: 74 }
  ];
  mockUsers.sort(function(a, b) { return (b.totalXP || 0) - (a.totalXP || 0); });
  renderLeaderboardList(mockUsers, '（示例数据——服务器暂时不可达）');
}

/* ===== Friends ===== */
var _friendsTab = 'following';

function renderFriends() {
  var listEl = document.getElementById('friendsList');
  if (!listEl) return;
  listEl.innerHTML = '<p style="color:var(--text-light);text-align:center;padding:40px;">加载中...</p>';

  document.querySelectorAll('.friends-tab').forEach(function(tab) {
    tab.addEventListener('click', function() {
      document.querySelectorAll('.friends-tab').forEach(function(t) { t.classList.remove('active'); t.classList.remove('btn-primary'); t.classList.add('btn-secondary'); });
      this.classList.add('active'); this.classList.remove('btn-secondary'); this.classList.add('btn-primary');
      _friendsTab = this.getAttribute('data-tab');
      renderFriends();
    });
  });

  var searchBtn = document.getElementById('friendSearchBtn');
  var searchInput = document.getElementById('friendSearch');
  if (searchBtn && searchInput) {
    searchBtn.addEventListener('click', function() {
      var q = searchInput.value.trim();
      if (!q) return;
      if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn()) {
        apiAdapter.searchUsers(q).then(function(data) {
          renderFriendsList(data.users || data || [], true);
        }).catch(function() {
          listEl.innerHTML = '<p style="color:var(--text-light);text-align:center;padding:40px;">搜索失败，请重试</p>';
        });
      } else {
        listEl.innerHTML = '<p style="color:var(--text-light);text-align:center;padding:40px;">需要登录后使用此功能</p>';
      }
    });
  }

  if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn()) {
    if (_friendsTab === 'following') {
      apiAdapter.getFollowing().then(function(data) {
        renderFriendsList(data.following || data || [], false);
      }).catch(function() { renderFriendsMock(); });
    } else {
      apiAdapter.getFollowers().then(function(data) {
        renderFriendsList(data.followers || data || [], false);
      }).catch(function() { renderFriendsMock(); });
    }
  } else {
    renderFriendsMock();
  }
}

function renderFriendsList(users, isSearch) {
  var listEl = document.getElementById('friendsList');
  if (!listEl) return;
  if (!users || users.length === 0) {
    listEl.innerHTML = '<p style="color:var(--text-light);text-align:center;padding:40px;">' + (isSearch ? '未找到用户' : (_friendsTab === 'following' ? '还没有关注任何人' : '还没有粉丝')) + '</p>';
    return;
  }
  listEl.innerHTML = '';
  users.forEach(function(user) {
    var card = document.createElement('div');
    card.className = 'friend-card';
    var isFollowing = _friendsTab === 'following';
    card.innerHTML =
      '<div class="friend-avatar">' + escapeHtml(user.avatarEmoji || '👤') + '</div>' +
      '<div class="friend-info"><div class="friend-name">' + escapeHtml(user.nickname || user.username || '') + '</div><div class="friend-stats">' + (user.xp || 0) + ' XP | Lv.' + (user.level || 1) + '</div></div>' +
      '<button class="btn btn-sm ' + (isFollowing ? 'btn-danger' : 'btn-primary') + '" data-user-id="' + (user.id || user.username) + '">' + (isFollowing ? '取消关注' : '回关') + '</button>';
    listEl.appendChild(card);

    var actionBtn = card.querySelector('button');
    actionBtn.addEventListener('click', function() {
      var uid = this.getAttribute('data-user-id');
      if (isFollowing) {
        if (typeof apiAdapter !== 'undefined') apiAdapter.unfollowUser(uid).catch(function(){});
        showToast('已取消关注', 'info');
        card.remove();
      } else {
        if (typeof apiAdapter !== 'undefined') apiAdapter.followUser(uid).catch(function(){});
        showToast('已关注', 'success');
        this.textContent = '取消关注';
        this.classList.remove('btn-primary'); this.classList.add('btn-danger');
      }
    });
  });
}

function renderFriendsMock() {
  var listEl = document.getElementById('friendsList');
  if (!listEl) return;
  listEl.innerHTML = '<p style="color:var(--text-light);text-align:center;padding:40px;">需要登录后使用好友功能</p>';
}

/* ===== Admin Panel ===== */
function renderAdmin() {
  var statsEl = document.getElementById('adminStats');
  var bodyEl = document.getElementById('adminUserBody');
  if (!statsEl || !bodyEl) return;

  statsEl.innerHTML = '<div class="summary-card"><div class="value">-</div><div class="label">总用户</div></div>' +
    '<div class="summary-card"><div class="value">-</div><div class="label">今日活跃</div></div>' +
    '<div class="summary-card"><div class="value">-</div><div class="label">总 XP</div></div>' +
    '<div class="summary-card"><div class="value">-</div><div class="label">新注册</div></div>';

  bodyEl.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:20px;color:var(--text-light);">加载中...</td></tr>';

  if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn()) {
    apiAdapter.getAdminStats().then(function(stats) {
      if (statsEl) statsEl.innerHTML =
        '<div class="summary-card"><div class="value">' + (stats.totalUsers || '-') + '</div><div class="label">总用户</div></div>' +
        '<div class="summary-card"><div class="value">' + (stats.todayActive || '-') + '</div><div class="label">今日活跃</div></div>' +
        '<div class="summary-card"><div class="value">' + (stats.totalXp || '-') + '</div><div class="label">总 XP</div></div>' +
        '<div class="summary-card"><div class="value">' + (stats.newRegistrations || '-') + '</div><div class="label">新注册</div></div>';
    }).catch(function() {});

    apiAdapter.getAdminUsers().then(function(data) {
      renderAdminUserTable(data.users || data || []);
    }).catch(function() {
      bodyEl.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:20px;color:var(--text-light);">加载失败</td></tr>';
    });

    var searchInput = document.getElementById('adminSearchUser');
    if (searchInput) {
      searchInput.addEventListener('input', debounce(function() {
        var q = searchInput.value.trim();
        apiAdapter.getAdminUsers(q).then(function(data) {
          renderAdminUserTable(data.users || data || []);
        }).catch(function() {});
      }, 400));
    }
  }
}

function renderAdminUserTable(users) {
  var bodyEl = document.getElementById('adminUserBody');
  if (!bodyEl) return;
  if (!users || users.length === 0) {
    bodyEl.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:20px;color:var(--text-light);">无用户数据</td></tr>';
    return;
  }
  bodyEl.innerHTML = '';
  users.forEach(function(u) {
    var tr = document.createElement('tr');
    tr.innerHTML =
      '<td>' + (u.id || '-') + '</td>' +
      '<td>' + (u.username || '-') + '</td>' +
      '<td>' + (u.xp || 0) + '</td>' +
      '<td>Lv.' + (u.level || 1) + '</td>' +
      '<td>' + (u.createdAt || '-') + '</td>' +
      '<td><button class="btn btn-sm btn-secondary admin-ban-btn" data-id="' + (u.id || '') + '" data-banned="' + (u.banned || false) + '">' + (u.banned ? '解封' : '封禁') + '</button></td>';
    bodyEl.appendChild(tr);

    var banBtn = tr.querySelector('.admin-ban-btn');
    if (banBtn) {
      banBtn.addEventListener('click', function() {
        var uid = this.getAttribute('data-id');
        var isBanned = this.getAttribute('data-banned') === 'true';
        if (isBanned) {
          if (typeof apiAdapter !== 'undefined') apiAdapter.unbanUser(uid).catch(function(){});
          showToast('已解封用户', 'info');
        } else {
          if (typeof apiAdapter !== 'undefined') apiAdapter.banUser(uid).catch(function(){});
          showToast('已封禁用户', 'warning');
        }
      });
    }
  });
}

/* ===== Settings Feature Extensions ===== */

// 统一渲染头像：有图片头像（state.avatarUrl）时优先用图片，否则回退 emoji
function applyAvatarDisplays() {
  var hasImage = !!(state && state.avatarUrl);
  // 导航栏头像（nav-user 内的 👤 文本）
  var navUser = document.getElementById('navUser');
  if (navUser) {
    var img = document.getElementById('navAvatarImg');
    if (hasImage) {
      if (!img) {
        var emojiNode = navUser.firstChild;
        if (emojiNode && emojiNode.nodeType === 3) {
          navUser.setAttribute('data-avatar-emoji', emojiNode.textContent);
          emojiNode.textContent = '';
        }
        img = document.createElement('img');
        img.id = 'navAvatarImg';
        img.className = 'nav-avatar-img';
        img.alt = '头像';
        navUser.insertBefore(img, navUser.firstChild);
      }
      if (img.getAttribute('src') !== state.avatarUrl) img.setAttribute('src', state.avatarUrl);
    } else if (img) {
      if (img.parentNode) img.parentNode.removeChild(img);
      var savedEmoji = navUser.getAttribute('data-avatar-emoji');
      var firstNode = navUser.firstChild;
      if (firstNode && firstNode.nodeType === 3 && savedEmoji !== null) {
        firstNode.textContent = savedEmoji;
        navUser.removeAttribute('data-avatar-emoji');
      }
    }
  }
  // 设置页头像预览
  var preview = document.getElementById('avatarUploadPreview');
  if (preview) {
    if (hasImage) {
      preview.innerHTML = '';
      var previewImg = document.createElement('img');
      previewImg.src = state.avatarUrl;
      previewImg.alt = '当前头像';
      preview.appendChild(previewImg);
    } else {
      preview.textContent = state.avatarEmoji || '👤';
    }
  }
}

function setupAvatarNickname() {
  var picker = document.getElementById('emojiPicker');
  if (picker) {
    picker.querySelectorAll('.emoji-option').forEach(function(opt) {
      opt.addEventListener('click', function() {
        picker.querySelectorAll('.emoji-option').forEach(function(o) { o.classList.remove('selected'); });
        this.classList.add('selected');
        state.avatarEmoji = this.getAttribute('data-emoji');
        // 选择 emoji 即放弃图片头像，回退 emoji 逻辑
        if (state.avatarUrl) {
          state.avatarUrl = null;
          applyAvatarDisplays();
        }
        saveState();
      });
    });
    // Restore selection
    if (state.avatarEmoji) {
      var selected = picker.querySelector('[data-emoji="' + state.avatarEmoji + '"]');
      if (selected) {
        picker.querySelectorAll('.emoji-option').forEach(function(o) { o.classList.remove('selected'); });
        selected.classList.add('selected');
      }
    }
  }

  var nickInput = document.getElementById('nicknameInput');
  if (nickInput) {
    nickInput.value = state.nickname || '';
  }

  var saveProfileBtn = document.getElementById('saveProfileBtn');
  if (saveProfileBtn) {
    saveProfileBtn.addEventListener('click', function() {
      var newNick = document.getElementById('nicknameInput').value.trim();
      var newAvatar = state.avatarEmoji;
      var selectedEmoji = document.querySelector('#emojiPicker .emoji-option.selected');
      if (selectedEmoji) newAvatar = selectedEmoji.getAttribute('data-emoji');

      state.nickname = newNick;
      state.avatarEmoji = newAvatar;
      saveState();

      if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn()) {
        apiAdapter.updateProfile({ nickname: newNick, avatarEmoji: newAvatar }).catch(function() {});
      }

      // Update nav display
      var navUserEl = document.getElementById('navUsername');
      if (navUserEl) navUserEl.textContent = newNick || authModule.getCurrentUser() || '游客';

      showToast('资料保存成功', 'success');
    });
  }

  // 初始化头像显示（导航栏 + 设置页预览）
  applyAvatarDisplays();
}

function loadEmailStatus() {
  var statusEl = document.getElementById('emailStatus');
  var bindBtn = document.getElementById('bindEmailBtn');
  var emailInput = document.getElementById('emailInput');
  if (!statusEl) return;

  if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn()) {
    apiAdapter.getEmailStatus().then(function(data) {
      // 后端契约：GET /api/email/status → { email, emailVerified }（无 bound 键，用 email 非空判断已绑定）
      if (data && data.email) {
        statusEl.textContent = '已绑定: ' + data.email + (data.emailVerified ? '' : '（待验证）');
        statusEl.style.color = data.emailVerified ? 'var(--success)' : 'var(--warning)';
        // 已绑定：隐藏绑定表单
        if (bindBtn) bindBtn.style.display = 'none';
        if (emailInput) emailInput.style.display = 'none';
      } else {
        statusEl.textContent = '未绑定';
        statusEl.style.color = 'var(--text-light)';
      }
    }).catch(function() {
      statusEl.textContent = '未知';
    });
  }

  if (bindBtn && emailInput) {
    bindBtn.addEventListener('click', function() {
      var email = emailInput.value.trim();
      if (!email || !email.includes('@')) { showToast('请输入有效的邮箱地址', 'error'); return; }
      if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn()) {
        apiAdapter.bindEmail(email).then(function() {
          showToast('邮箱绑定成功，请查收验证邮件', 'success');
          statusEl.textContent = '待验证: ' + email;
          statusEl.style.color = 'var(--warning)';
        }).catch(function(err) {
          showToast(err.message || '绑定失败', 'error');
        });
      } else {
        showToast('邮箱绑定请求已发送（离线模式）', 'info');
      }
    });
  }
}

function setupReminders() {
  var toggle = document.getElementById('reminderToggle');
  var timeInput = document.getElementById('reminderTime');
  if (toggle) {
    toggle.checked = state.reminderEnabled || false;
    toggle.addEventListener('change', function() {
      state.reminderEnabled = this.checked;
      saveState();
      if (this.checked) {
        if ('Notification' in window && Notification.permission === 'default') {
          Notification.requestPermission();
        }
        showToast('学习提醒已开启', 'success');
      } else {
        showToast('学习提醒已关闭', 'info');
      }
    });
  }
  if (timeInput) {
    timeInput.value = state.reminderTime || '09:00';
    timeInput.addEventListener('change', function() {
      state.reminderTime = this.value;
      saveState();
    });
  }
}

function loadSessions() {
  var container = document.getElementById('sessionsList');
  if (!container) return;

  container.innerHTML = '<div class="session-item"><span class="session-info">当前设备 - 浏览器</span><span class="session-current">当前</span></div>';

  if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn()) {
    apiAdapter.getSessions().then(function(data) {
      // 后端契约：GET /api/sessions → { sessions: [{ id, deviceInfo, ipAddress, createdAt, lastActive, expiresAt, isCurrent }] }
      var sessions = Array.isArray(data && data.sessions) ? data.sessions : [];
      if (sessions.length > 0) {
        container.innerHTML = '';
        sessions.forEach(function(sess, idx) {
          var div = document.createElement('div');
          div.className = 'session-item';
          var sid = sess.id != null ? String(sess.id) : '';
          div.innerHTML =
            '<span class="session-info">' + escapeHtml(sess.deviceInfo || '设备 ' + (idx + 1)) + ' - ' + escapeHtml(sess.ipAddress || '') + (sess.lastActive ? ' (' + escapeHtml(String(sess.lastActive)) + ')' : '') + '</span>' +
            (sess.isCurrent ? '<span class="session-current">当前</span>' : (sid ? '<button class="btn btn-sm btn-danger" data-sid="' + escapeHtml(sid) + '">移除</button>' : ''));
          container.appendChild(div);

          var removeBtn = div.querySelector('button[data-sid]');
          if (removeBtn) {
            removeBtn.addEventListener('click', function() {
              var rid = this.getAttribute('data-sid');
              if (typeof apiAdapter !== 'undefined' && rid) apiAdapter.deleteSession(rid).catch(function(){});
              div.remove();
              showToast('会话已移除', 'info');
            });
          }
        });
      }
    }).catch(function() {});
  }

  var logoutOtherBtn = document.getElementById('logoutOtherDevices');
  if (logoutOtherBtn) {
    logoutOtherBtn.addEventListener('click', function() {
      showModal('退出其他设备', '<p>确定要退出所有其他设备的登录吗？</p>', true).then(function(ok) {
        if (ok) {
          if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn()) {
            apiAdapter.deleteOtherSessions().then(function() {
              showToast('其他设备已退出登录', 'success');
              loadSessions();
            }).catch(function(err) {
              showToast(err.message || '操作失败', 'error');
            });
          } else {
            showToast('操作完成（离线模式）', 'info');
          }
        }
      });
    });
  }
}

function loadActivityLogs() {
  var logsList = document.getElementById('logsList');
  if (!logsList) return;

  logsList.innerHTML = '<div style="font-size:13px;color:var(--text-light);padding:4px 0;">正在加载活动日志...</div>';

  if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn()) {
    apiAdapter.getLogs().then(function(data) {
      var logs = data.logs || data || [];
      if (logs.length === 0) {
        logsList.innerHTML = '<div style="font-size:13px;color:var(--text-light);padding:4px 0;">暂无活动记录</div>';
        return;
      }
      logsList.innerHTML = '';
      logs.slice(0, 10).forEach(function(log) {
        var div = document.createElement('div');
        div.style.cssText = 'font-size:12px;color:var(--text-light);padding:4px 0;border-bottom:1px solid var(--border-light);';
        div.textContent = (log.time || '') + ' - ' + (log.action || log.message || '活动记录');
        logsList.appendChild(div);
      });
    }).catch(function() {
      logsList.innerHTML = '<div style="font-size:13px;color:var(--text-light);padding:4px 0;">无法加载日志</div>';
    });
  } else {
    // Show local activity
    var recentRecords = state.questionRecords.slice(-5);
    if (recentRecords.length === 0) {
      logsList.innerHTML = '<div style="font-size:13px;color:var(--text-light);padding:4px 0;">暂无活动记录</div>';
      return;
    }
    logsList.innerHTML = '';
    recentRecords.forEach(function(rec) {
      var div = document.createElement('div');
      div.style.cssText = 'font-size:12px;color:var(--text-light);padding:4px 0;border-bottom:1px solid var(--border-light);';
      div.textContent = (rec.timestamp || new Date().toLocaleString()) + ' - ' + (rec.correct ? '答对' : '答错') + ' 一道' + (rec.type || '练习') + '题';
      logsList.appendChild(div);
    });
  }
}

function setupAccountDeletion() {
  var deleteBtn = document.getElementById('deleteAccountBtn');
  if (!deleteBtn) return;

  deleteBtn.addEventListener('click', function() {
    showModal('删除账号', '<p style="color:var(--danger);font-weight:600;">警告：此操作不可逆！</p><p>你的所有学习数据将被永久删除。</p><p>请输入密码确认：</p><input type="password" id="confirmDeletePwd" placeholder="输入密码" style="width:100%;padding:8px;margin-top:8px;border:1px solid var(--border);border-radius:6px;">', true).then(function(ok) {
      if (ok) {
        var pwd = document.getElementById('confirmDeletePwd');
        var password = pwd ? pwd.value : '';
        if (!password) { showToast('请输入密码确认', 'error'); return; }

        if (typeof apiAdapter !== 'undefined' && apiAdapter.isLoggedIn()) {
          apiAdapter.deleteAccount(password).then(function() {
            showToast('账号已删除', 'danger');
            setTimeout(function() { doLogout(); }, 1500);
          }).catch(function(err) {
            showToast(err.message || '删除失败', 'error');
          });
        } else {
          showModal('删除账号', '<p>离线模式下，请清除浏览器数据来删除本地账号信息。</p>', false);
        }
      }
    });
  });
}

/* ===== Forgot Password ===== */
function setupForgotPassword() {
  var forgotLink = document.getElementById('forgotPasswordLink');
  var backToLogin = document.getElementById('backToLogin');
  var forgotForm = document.getElementById('authForgotPassword');
  var loginForm = document.getElementById('authLogin');
  var registerForm = document.getElementById('authRegister');

  if (forgotLink && forgotForm && loginForm) {
    forgotLink.addEventListener('click', function(e) {
      e.preventDefault();
      loginForm.style.display = 'none';
      if (registerForm) registerForm.style.display = 'none';
      forgotForm.style.display = '';
    });
  }

  if (backToLogin && forgotForm && loginForm) {
    backToLogin.addEventListener('click', function(e) {
      e.preventDefault();
      forgotForm.style.display = 'none';
      loginForm.style.display = '';
    });
  }

  if (forgotForm) {
    forgotForm.addEventListener('submit', function(e) {
      e.preventDefault();
      var email = document.getElementById('resetEmail').value.trim();
      if (!email || !email.includes('@')) { showToast('请输入有效的邮箱地址', 'error'); return; }

      if (typeof apiAdapter !== 'undefined') {
        apiAdapter.requestPasswordReset(email).then(function() {
          showToast('重置链接已发送到您的邮箱', 'success');
          forgotForm.style.display = 'none';
          if (loginForm) loginForm.style.display = '';
        }).catch(function(err) {
          showToast(err.message || '发送失败，请检查邮箱是否正确', 'error');
        });
      } else {
        showToast('密码重置请求已提交（离线模式）', 'info');
      }
    });
  }
}
