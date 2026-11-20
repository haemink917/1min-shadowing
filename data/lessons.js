// 문장 데이터. 시간은 초 단위, 영상 화면 자막이 바뀌는 시점을 0.5초 간격 프레임으로 확인해 만들었어요.
// 소리와 살짝 어긋나면 start/end 값만 고치면 됩니다.
window.LESSONS = [
  {
    id: "wedding-custom",
    title: "한국에 이런 풍습이 진짜 있었다고?!",
    subtitle: "신랑 발바닥 때리기 · 집들이 노래",
    level: "중급 · 반말/존댓말 섞임",
    video: "videos/wedding-custom.mp4",
    poster: "videos/wedding-custom.jpg",
    sentences: [
      { start: 0.4,  end: 3.5,  ko: "나 나중에 오빠 발바닥 맞을 때 이 노래 부르려고.", en: "Later, when you get your feet whacked, I'm gonna sing this song.", note: "-(으)려고: ~하려고 한다 (의도)" },
      { start: 3.5,  end: 5.5,  ko: "그 전통이 원래 있는 거야?", en: "Is that actually a tradition?", note: "-는 거야?: 반말 질문" },
      { start: 5.5,  end: 7.2,  ko: "나도 잘 몰라. 근데 이제…", en: "I don't really know either. But anyway…", note: "근데 이제: 이야기를 이어갈 때 쓰는 말버릇" },
      { start: 9.4,  end: 12.5, ko: "아! 우리 새댁 노래 들어야지.", en: "Oh! We've gotta hear the new bride sing.", note: "새댁: 갓 결혼한 여자 / -아야지: 당연히 해야 한다" },
      { start: 12.9, end: 14.6, ko: "아유, 못 불러요~", en: "Oh no, I can't sing~", note: "못 + 동사: 능력이 없어서 못 함" },
      { start: 15.4, end: 16.5, ko: "아~ 왜 못 불러?", en: "Aw, why can't you?" },
      { start: 16.5, end: 18.0, ko: "아유, 저 노래 못해요.", en: "Oh, I'm really bad at singing.", note: "노래(를) 못하다: 노래 실력이 없다" },
      { start: 17.9, end: 20.1, ko: "안 되겠다. 야, 신랑 잡아!", en: "This won't do. Hey, grab the groom!", note: "안 되겠다: 이대로는 안 되겠다" },
      { start: 21.4, end: 23.1, ko: "이래도 안 불러?", en: "Still not gonna sing?", note: "이래도: 이렇게 해도" },
      { start: 24.4, end: 26.1, ko: "아, 알겠어요. 부를게요.", en: "Okay, okay. I'll sing.", note: "-(으)ㄹ게요: 상대에게 약속·의지" },
      { start: 42.9, end: 45.0, ko: "제수씨, 이제 그만 불러도 돼요.", en: "You can stop singing now.", note: "영상 자막은 '되요'지만 맞춤법은 '돼요' / 제수씨: 남편 쪽 남자가 동생·친구의 아내를 부르는 말" },
      { start: 51.9, end: 53.1, ko: "그럼 이제 저희 가보겠습니다.", en: "Well then, we'll be going now.", note: "-겠습니다: 격식체, 공손하게 떠날 때" },
      { start: 53.0, end: 54.7, ko: "아니, 좀 더 듣고 가세요.", en: "No, stay and listen a little longer.", note: "-고 가세요: ~하고 가세요" }
    ]
  },
  {
    id: "antman",
    title: "앤트맨이 개미한테 물려서 능력을 얻었다면?",
    subtitle: "밈 · 혼잣말 콩트",
    level: "초중급 · 빠른 구어체",
    video: "videos/antman.mp4",
    poster: "videos/antman.jpg",
    sentences: [
      { start: 0.0,  end: 4.0,  ko: "근데 저 앤트맨 처음 나왔을 때 스파이더맨처럼 개미에 물려서 능력을 얻은 히어로인가 생각했거든요.", en: "When Ant-Man first came out, I thought he got his powers from an ant bite, like Spider-Man.", note: "-거든요: 이유·배경을 설명할 때" },
      { start: 4.0,  end: 5.6,  ko: "생각해 보니까 그게 아니어서 천만다행임.", en: "Thank god that's not how it went.", note: "-임: 인터넷 말투 (~이다) / 천만다행: 정말 다행" },
      { start: 5.5,  end: 7.2,  ko: "진짜 그랬으면 영화가 어땠을지 상상해 보세요.", en: "Imagine what the movie would've been like if he did.", note: "-았으면 ~었을지: 가정" },
      { start: 7.0,  end: 8.4,  ko: "나 앤트맨, 드디어 널 잡으러 왔어.", en: "I'm Ant-Man. I'm finally here to get you.", note: "-(으)러 오다: ~하러 오다 (목적)" },
      { start: 8.5,  end: 9.8,  ko: "멍청한 자식. 네 발밑을 보라고.", en: "You idiot. Look under your feet.", note: "-라고: 강조해서 다시 말할 때 (거친 말투)" },
      { start: 9.9,  end: 10.7, ko: "뭐?", en: "What?" },
      { start: 11.2, end: 13.8, ko: "앤트맨 뭐 하는 거야, 빨리 움직여!", en: "Ant-Man, what are you doing? Hurry up!", note: "뭐 하는 거야: 답답할 때 / 빨리 + 명령" },
      { start: 14.8, end: 16.1, ko: "포기하지 마!", en: "Don't give up!", note: "-지 마: 반말 금지 명령" }
    ]
  }
];
