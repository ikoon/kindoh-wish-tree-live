// 빈 카드에 표시할 소원. 등록된 소원은 이 목록보다 먼저 배치됩니다.
const sampleWishes = [
  {
    "id": "sample-globe",
    "kind": "globe",
    "title": "우리 가족 건강",
    "message": "새해에도 우리 가족 모두 건강하고, 저녁마다 함께 웃을 수 있기를."
  },
  {
    "id": "sample-soldier",
    "kind": "soldier",
    "title": "첫걸음 응원해",
    "message": "작은 발로 내딛는 너의 첫걸음, 엄마 아빠가 곁에서 지켜볼게."
  },
  {
    "id": "sample-stocking",
    "kind": "stocking",
    "title": "눈사람 만들기",
    "message": "눈이 소복이 오는 날, 아이와 당근 코 눈사람을 만들고 싶어요."
  },
  {
    "id": "sample-cookie",
    "kind": "cookie",
    "title": "할머니와 성탄절",
    "message": "이번 크리스마스에는 할머니와 쿠키를 굽고 따뜻할 때 나눠 먹고 싶어요."
  },
  {
    "id": "sample-gold",
    "kind": "gold",
    "title": "오늘도 꿀잠",
    "message": "우리 아기가 포근히 잠들어 아침에 방긋 웃으며 눈을 뜨길."
  },
  {
    "id": "sample-06",
    "kind": "cookie",
    "title": "붕어빵 반반",
    "message": "엄마는 팥, 나는 슈크림. 집에 가는 길에 따끈한 붕어빵을 반씩 나눠 먹고 싶어요."
  },
  {
    "id": "sample-07",
    "kind": "globe",
    "title": "첫눈 오는 날",
    "message": "첫눈이 내리면 하던 일을 잠깐 멈추고 온 가족이 창가에 모이기를."
  },
  {
    "id": "sample-08",
    "kind": "stocking",
    "title": "양말 속 편지",
    "message": "올해는 선물 양말에 아빠에게 쓴 손편지도 몰래 넣어둘래요."
  },
  {
    "id": "sample-09",
    "kind": "soldier",
    "title": "아빠랑 자전거",
    "message": "따뜻한 봄이 오면 아빠 손을 놓고 두 바퀴로 달려 보고 싶어요."
  },
  {
    "id": "sample-10",
    "kind": "cookie",
    "title": "같이 굽는 빵",
    "message": "동그란 반죽이 부풀 때까지 동생이랑 오븐 앞에서 기다리고 싶어요."
  },
  {
    "id": "sample-11",
    "kind": "globe",
    "title": "바다 보러 가자",
    "message": "파도가 발끝에 닿을 때 우리 아이가 어떤 표정을 지을지 궁금해요."
  },
  {
    "id": "sample-12",
    "kind": "gold",
    "title": "별 하나 찾기",
    "message": "저녁 산책길에 가장 밝은 별을 찾아 우리끼리 이름을 붙여 줄래요."
  },
  {
    "id": "sample-13",
    "kind": "soldier",
    "title": "학교 가는 길",
    "message": "입학 첫날, 짝꿍에게 먼저 웃으며 인사할 용기가 생기기를."
  },
  {
    "id": "sample-14",
    "kind": "stocking",
    "title": "이불 속 동화",
    "message": "오늘 밤에는 아이가 고른 동화책을 마지막 장까지 함께 읽고 싶어요."
  },
  {
    "id": "sample-15",
    "kind": "cookie",
    "title": "딸기 한 바구니",
    "message": "딸기를 직접 따서 제일 빨간 한 알을 할아버지께 드리고 싶어요."
  },
  {
    "id": "sample-16",
    "kind": "globe",
    "title": "따뜻한 안부",
    "message": "멀리 사는 친구에게 오늘은 꼭 전화해서 목소리를 듣고 싶어요."
  },
  {
    "id": "sample-17",
    "kind": "cookie",
    "title": "토끼 모양 송편",
    "message": "할머니에게 배워서 귀가 쫑긋한 토끼 송편을 만들어 볼래요."
  },
  {
    "id": "sample-18",
    "kind": "soldier",
    "title": "첫 수영 성공",
    "message": "물안경을 쓰고 숨을 후 내쉬며 수영장 끝까지 가 보고 싶어요."
  },
  {
    "id": "sample-19",
    "kind": "stocking",
    "title": "기차 타는 아침",
    "message": "창가 자리에 앉아 논과 강을 지나 외갓집에 가고 싶어요."
  },
  {
    "id": "sample-20",
    "kind": "globe",
    "title": "꽃 피는 베란다",
    "message": "작은 화분에 심은 씨앗이 봄에 무슨 색 꽃을 피울지 기다려져요."
  },
  {
    "id": "sample-21",
    "kind": "cookie",
    "title": "귤 까는 저녁",
    "message": "식구들이 한 이불에 발을 넣고 새콤한 귤을 까 먹는 저녁이 많아지길."
  },
  {
    "id": "sample-22",
    "kind": "soldier",
    "title": "한 곡 완주",
    "message": "자꾸 틀리는 마지막 마디까지 연습해서 생일 축하 노래를 쳐 줄래요."
  },
  {
    "id": "sample-23",
    "kind": "stocking",
    "title": "썰매 타는 날",
    "message": "동생이랑 번갈아 썰매를 끌고 언덕 위에서 신나게 내려오고 싶어요."
  },
  {
    "id": "sample-24",
    "kind": "globe",
    "title": "달 사진 한 장",
    "message": "보름달이 뜨는 밤에 엄마 손 위에 달이 놓인 것처럼 사진을 찍고 싶어요."
  },
  {
    "id": "sample-25",
    "kind": "cookie",
    "title": "식탁 위 꽃다발",
    "message": "시장에 가면 작은 꽃다발을 골라 우리 집 식탁에 꽂아 두고 싶어요."
  },
  {
    "id": "sample-26",
    "kind": "soldier",
    "title": "씩씩한 인사",
    "message": "아침마다 만나는 경비 아저씨께 내일은 큰 소리로 인사할래요."
  },
  {
    "id": "sample-27",
    "kind": "stocking",
    "title": "나만의 목도리",
    "message": "처음 뜨는 목도리가 조금 삐뚤어도 끝까지 떠서 언니에게 줄래요."
  },
  {
    "id": "sample-28",
    "kind": "globe",
    "title": "소풍 가는 토요일",
    "message": "김밥을 싸서 공원에 가고, 잔디에 누워 구름 모양을 맞혀 보고 싶어요."
  },
  {
    "id": "sample-29",
    "kind": "cookie",
    "title": "달콤한 생일상",
    "message": "미역국을 저으며 엄마 생일상을 내 손으로 차리고 싶어요."
  },
  {
    "id": "sample-30",
    "kind": "gold",
    "title": "종소리 울리는 밤",
    "message": "성탄 전날 창문을 조금 열고 아빠와 함께 멀리서 울리는 종소리를 듣고 싶어요."
  },
  {
    "id": "sample-31",
    "kind": "soldier",
    "title": "연날리기 도전",
    "message": "할아버지랑 만든 꼬리연이 운동장 나무보다 더 높이 날기를."
  },
  {
    "id": "sample-32",
    "kind": "globe",
    "title": "네 식구 사진",
    "message": "늘 사진을 찍어 주는 아빠까지 네 식구가 한 장에 꼭 같이 나오기를."
  },
  {
    "id": "sample-33",
    "kind": "cookie",
    "title": "감자 캐는 손",
    "message": "흙 속에 숨은 감자를 찾아서 저녁에 포슬포슬하게 쪄 먹고 싶어요."
  },
  {
    "id": "sample-34",
    "kind": "stocking",
    "title": "강아지 산책",
    "message": "강아지가 좋아하는 냄새를 실컷 맡을 수 있게 오늘은 천천히 걸을래요."
  },
  {
    "id": "sample-35",
    "kind": "cookie",
    "title": "비 오는 날 전",
    "message": "빗소리를 들으며 부침개를 뒤집고 가장 바삭한 가장자리를 나눠 먹고 싶어요."
  },
  {
    "id": "sample-36",
    "kind": "globe",
    "title": "새해 첫 해돋이",
    "message": "담요를 둘러쓰고 수평선 위로 해가 올라오는 순간을 같이 보고 싶어요."
  },
  {
    "id": "sample-37",
    "kind": "soldier",
    "title": "친구와 화해",
    "message": "내일은 친구에게 먼저 다가가서 미안했다고 말할 수 있기를."
  },
  {
    "id": "sample-38",
    "kind": "stocking",
    "title": "포근한 낮잠",
    "message": "나른한 오후에 아기 손을 살며시 잡고 나도 잠깐 눈을 붙이고 싶어요."
  },
  {
    "id": "sample-39",
    "kind": "cookie",
    "title": "동생의 첫 그림",
    "message": "동생이 그린 알록달록한 첫 그림을 냉장고 한가운데 붙여 주고 싶어요."
  },
  {
    "id": "sample-40",
    "kind": "globe",
    "title": "반딧불 만나는 밤",
    "message": "여름밤에 불을 끄고 풀숲에서 반짝이는 작은 불빛을 함께 찾아볼래요."
  },
  {
    "id": "sample-41",
    "kind": "soldier",
    "title": "혼자 묶는 신발",
    "message": "두 개의 토끼 귀를 꼭 잡고 운동화 끈을 혼자 묶어 보고 싶어요."
  },
  {
    "id": "sample-42",
    "kind": "cookie",
    "title": "엄마의 쉬는 날",
    "message": "엄마가 늦잠을 자는 동안 아빠랑 조용히 아침 토스트를 준비할래요."
  },
  {
    "id": "sample-43",
    "kind": "stocking",
    "title": "발자국 두 줄",
    "message": "아무도 밟지 않은 눈길에 우리 둘의 발자국을 나란히 남기고 싶어요."
  },
  {
    "id": "sample-44",
    "kind": "globe",
    "title": "다시 만나는 봄",
    "message": "겨우내 못 만난 사촌들과 벚꽃 아래에서 숨바꼭질하고 싶어요."
  },
  {
    "id": "sample-45",
    "kind": "soldier",
    "title": "끝까지 달리기",
    "message": "운동회 날 내 속도로 끝까지 달리고 결승선에서 친구와 손뼉을 칠래요."
  },
  {
    "id": "sample-46",
    "kind": "cookie",
    "title": "별 모양 쿠키",
    "message": "가장 큰 별 모양 쿠키에 초콜릿을 바르고 동생이랑 반으로 나눠 먹을래요."
  }
];
