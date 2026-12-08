// 문장 데이터. 시간은 초 단위예요.
// 시간은 Whisper 음성 인식 결과(실제 소리 기준)로 맞췄고, 문장 내용은 화면 자막과 대조했어요.
//  - Whisper가 잘못 들은 단어(이름, 드문 단어)는 화면 자막을 따름
//  - 자막이 줄이거나 뺀 말(아니, 이제, 진짜, -임 등)은 실제 말한 대로 넣음
// 소리와 살짝 어긋나면 start/end 값만 고치면 됩니다.
// 피드에는 이 배열 순서대로 나와요.
// 사용자는 외국인 학습자라서 ko(연습할 문장)와 title(원래 영상 제목)만 한국어이고, 나머지 설명은 영어예요.
window.LESSONS = [
  {
    id: "pepero-day",
    vocab: ["빼빼로", "선화", "여보", "보쌈", "막국수", "서프라이즈", "웃음꽃", "퍼스널 컬러", "찰떡"], // 받아쓰기 힌트: 틀리기 쉬운 고유명사·드문 단어만 (문장 전체는 X)
    title: "안 챙기기로 했던 빼빼로 데이",
    subtitle: "Couple vlog · A surprise Pepero Day gift",
    level: "Beginner–Intermediate · Casual speech",
    video: "videos/pepero-day.mp4",
    poster: "videos/pepero-day.jpg",
    sentences: [
      { start: 3.68,  end: 5.38, ko: "아니, 안 챙기기로 했잖아~", en: "Wait, we said we weren't doing anything for it~", note: "-기로 하다: to agree/decide to do something" },
      { start: 5.38,  end: 6.96,  ko: "그니까 뭔데~", en: "So what is it~?", note: "그니까: spoken short form of 그러니까 (so, I mean)" },
      { start: 6.96,  end: 8.58,  ko: "아니 이거 뭔데? 나보다 더 대단한데?", en: "Wait, what is this? It's even fancier than mine?", note: "-ㄴ데?: ending that shows surprise · N보다 더: more than N" },
      { start: 9.18,  end: 11.78, ko: "와, 뭔데~ 아니 꽃 뭔데~", en: "Wow, what is it~ seriously, what's with the flowers~", note: "아니: not 'no' here — a filler like 'wait' or 'seriously'" },
      { start: 12.02, end: 13.64, ko: "빼빼로 사려 하는데 옆에 꽃집이 있길래", en: "I was buying Pepero, and there was a flower shop right next to it", note: "-길래: 'since/because' (casual), explains why you did something" },
      { start: 13.78, end: 15.16, ko: "딱 봤는데! 어머 이쁘네?", en: "I took one look and — oh, how pretty!", note: "딱: 'just, right then' · 어머: 'oh my' (surprise)", pitch: false },
      { start: 15.77, end: 17.48, ko: "어머, 선화 또 잘 어울리겠네?", en: "Oh, this would look great on Seonhwa!", note: "-겠네: 'it must/would…' (guess) · 선화: his wife's name (sounds like 서놔 when spoken fast)", pitch: false },
      { start: 17.76, end: 18.66, ko: "그래가지고 어?", en: "So, uh — huh?", note: "그래가지고: casual 'so / and so' (= 그래서) · 어?: 'huh?' (sudden surprise)", pitch: false },
      { start: 21.4, end: 22.96, ko: "여보, 뚜껑을 열어 봐~", en: "Honey, open the lid~", note: "여보: 'honey' between spouses · -아 보다: try doing" },
      { start: 29.22, end: 30.88, ko: "아니 누가 맨날 보쌈 보쌈 거려 가지고", en: "Well, someone kept going 'bossam, bossam' every day, so…", note: "-거리다: to keep saying/doing something · -아 가지고: 'so' (casual)" },
      { start: 32.32, end: 34.1, ko: "어머, 뭐야 이거! 막국수까지!!", en: "Oh my, what's this! Even makguksu!!", note: "N까지: 'even N, on top of that'" },
      { start: 34.8, end: 35.28, ko: "고마워!", en: "Thank you!", note: "고마워: casual 'thank you'" },
      { start: 36.38, end: 37.5, ko: "이게 더 고마워!!", en: "I'm even more thankful for this!!", note: "더: more" },
      { start: 37.72, end: 38.4, ko: "내가 더 고마워!", en: "No, I'm more thankful!" },
      { start: 38.46, end: 39.84, ko: "어머, 이거 서프라이즈 장난 아니다, 이거!!!", en: "Oh my, this surprise is no joke!!!", note: "장난 아니다: slang for 'amazing, intense' (lit. 'not a joke')", pitch: false },
      { start: 40.54, end: 41.22, ko: "안에 뭐 있는지?", en: "(Did you know) what was inside?", note: "-는지: 'whether/what' (embedded question) · in speech the rest is often left unsaid" },
      { start: 41.8, end: 42.62, ko: "나 몰랐어!!", en: "I had no idea!!", note: "몰랐어: past tense of 모르다 (not know)" },
      { start: 43.52, end: 45.0, ko: "나 이거 빼빼로 되게 많이 준비했다고 했는데", en: "And here I thought I'd prepared a ton of Pepero…", note: "되게: 'really, very' (casual) · -다고 하다: to say that…" },
      { start: 45.18, end: 46.58, ko: "어머 이거 뭐야~? 이거 무슨 꽃이야?", en: "Oh, what's this~? What flowers are these?", note: "무슨 N: 'what kind of N'" },
      { start: 46.78, end: 47.52, ko: "이게 무슨 꽃이야!!", en: "What kind of flowers are these!!" },
      { start: 48.18, end: 49.72, ko: "그거는 진짜 꽃이고, 얘는 웃음꽃이지!!!", en: "Those are real flowers — and this one's a 'laughter flower'!!!", note: "웃음꽃: 'bloom of laughter' — a pun · 얘: short for 이 아이 (this one)" },
      { start: 50.7, end: 52.58, ko: "선화 닮은 퍼스널 컬러인 레드~", en: "Red — your personal color, just like you~", note: "닮다: to resemble", pitch: false },
      { start: 53.28, end: 54.76, ko: "내 퍼스널 컬러가 레드야?", en: "My personal color is red? lol", note: "-야?: casual question ending after a noun", pitch: false },
      { start: 55.14, end: 56.2, ko: "레드가 잘 어울리잖아~", en: "Red looks great on you~", note: "-잖아: 'you know…' (stating something obvious)" },
      { start: 56.92, end: 58.14, ko: "선화가 들고 있는 거 한 번만 보고 싶다!", en: "I just want to see you holding them, just once!", note: "-고 있다: '-ing' · -고 싶다: want to", pitch: false },
      { start: 58.14, end: 59.24, ko: "이래 가지고 산 거지~", en: "That's why I bought them~", note: "-아 가지고: 'so, because of this' (casual)", pitch: false },
      { start: 59.6, end: 60.5, ko: "어때? 들고 있으니까 잘 어울려?", en: "How is it? Do they suit me?", note: "어때?: 'how is it?' · -(으)니까: 'now that / since'" },
      { start: 60.66, end: 61.9, ko: "너무 잘 어울려!!", en: "They suit you so well!!", note: "너무: in casual speech, 'so, really' (positive)" },
      { start: 62.4, end: 63.42, ko: "너무 찰떡이야.", en: "It's a perfect match. lol", note: "찰떡: slang for 'a perfect fit' (lit. sticky rice cake)" }
    ]
  },
  {
    id: "birthday-call",
    vocab: ["가비", "가비야", "서른셋", "서른네 살", "툭툭거리다", "처져 가지고"], // 받아쓰기 힌트: 틀리기 쉬운 고유명사·드문 단어만 (문장 전체는 X)
    title: "청취자들 다 울린 역대급 생일 몰카",
    subtitle: "Radio · Mom's surprise birthday call",
    level: "Intermediate · Polite + casual",
    source: "KBS Cool FM, Gabi's Super Radio",
    video: "videos/birthday-call.mp4",
    poster: "videos/birthday-call.jpg",
    sentences: [
      { start: 0.0,  end: 1.02,  ko: "여보세요~", en: "Hello~", note: "여보세요: 'hello' — only on the phone" },
      { start: 1.38,  end: 3.08,  ko: "가비야~ 생일 축하해~", en: "Gabi~ Happy birthday~", note: "Name + 야/아: calling someone close (casual)" },
      { start: 4.98,  end: 9.2,  ko: "아니 잠깐만. 우리 딸이 엄마 마음을 몰라준다고 그러시는데", en: "Wait, hold on. You said your daughter doesn't understand how you feel…", note: "잠깐만: 'just a moment' · -는다고 그러시다: reporting what someone (respected) said" },
      { start: 9.2,  end: 10.76, ko: "아니, 몇 살이에요? 딸이 지금", en: "So how old is your daughter now?", note: "Spoken word order: the subject comes after the question", pitch: false },
      { start: 11.1, end: 11.74, ko: "서른셋이요.", en: "Thirty-three.", note: "-이요: makes a short answer polite" },
      { start: 12.8, end: 14.58, ko: "저랑 거의 이제 비슷하네요~?", en: "That's almost my age~?", note: "-네요: reacting to something you just learned · 이제: a common filler" },
      { start: 14.62, end: 17.7, ko: "딸들이 그래요. 툭툭거리고 막 그러잖아요.", en: "Daughters are like that. They snap at you and stuff, you know.", note: "툭툭거리다: to talk back curtly · 막: filler, 'and stuff'" },
      { start: 17.7, end: 21.7, ko: "근데 사실 엄마밖에 없어. 진짜 그거 표현을 못해서 그래요, 진짜.", en: "But honestly, mom is all they've got. They just can't express it, really.", note: "N밖에 없다: 'nothing but N' (always with a negative) · -아서 그래요: 'it's because…'" },
      { start: 21.7, end: 24.9, ko: "밖에서 이제 힘드니까 처져 가지고 와요.", en: "Things are hard out there, so they come home worn out.", note: "처지다: to feel down, drained · -(으)니까: because" },
      { start: 24.9, end: 26.86, ko: "그러면 엄마가 거기에 말을 못 시키겠어요.", en: "And then mom can't even get a word in.", note: "말을 시키다: to start talking to someone · -겠어요: 'it seems, I bet'", pitch: false },
      { start: 26.86, end: 28.7, ko: "제가 많이 좀 툭툭거리죠?", en: "I snap at you a lot, don't I?", note: "-죠?: 'right?' (checking with the listener)" },
      { start: 32.14, end: 35.36, ko: "밖에서 힘드니까~ 툭툭거려도 이해는 하죠.", en: "She's having a hard time out there~ so I understand, even if she snaps.", note: "-아도: 'even if' · -(으)니까: because" },
      { start: 35.42, end: 37.66, ko: "쟤 마음은 나밖에 없단 걸 알지.", en: "I know that in her heart, I'm all she has.", note: "-단 걸: short for -다는 것을" },
      { start: 39.42, end: 40.96, ko: "왜 그러세요~? 울고 있어요?", en: "What's wrong~? Are you crying?", note: "왜 그러세요?: polite 'what's wrong?'" },
      { start: 43.98, end: 46.28, ko: "가비야 사랑해~ 생일 축하하고", en: "Gabi, I love you~ Happy birthday, and", note: "-고: 'and' (linking two actions)" },
      { start: 46.28, end: 49.22, ko: "엄마는 가비가 있어서 너~무 행복해.", en: "Mom is so, so happy to have you.", note: "-어서: 'because' · Parents often call themselves 엄마/아빠" },
      { start: 49.86, end: 51.16, ko: "…저 근데 서른네 살이에요.", en: "…Um, actually I'm thirty-four.", note: "근데: short for 그런데 (but, by the way) · 서른네 살: 34 years old" }
    ]
  },
  {
    id: "antman",
    vocab: ["앤트맨", "스파이더맨", "히어로", "천만다행"], // 받아쓰기 힌트: 틀리기 쉬운 고유명사·드문 단어만 (문장 전체는 X)
    title: "앤트맨이 개미한테 물려서 능력을 얻었다면?",
    subtitle: "Meme · Solo comedy skit",
    level: "Beginner–Intermediate · Fast casual speech",
    video: "videos/antman.mp4",
    poster: "videos/antman.jpg",
    sentences: [
      { start: 0.1,  end: 3.82, ko: "근데 저 앤트맨 처음 나왔을 때 스파이더맨처럼 개미에 물려서 능력을 얻은 히어로인가 생각했거든요.", en: "When Ant-Man first came out, I thought he got his powers from an ant bite, like Spider-Man.", note: "-거든요: gives background or a reason · N처럼: like N" },
      { start: 3.82,  end: 5.5, ko: "생각해 보니까 그게 아니어서 천만다행이었던 거.", en: "Thinking about it, it's a huge relief that's not how it went.", note: "-었던 거: trailing casual ending ('it was…') · 천만다행: a huge relief" },
      { start: 5.5,  end: 7.2, ko: "진짜 그랬으면 영화가 어땠을지 상상해 보세요.", en: "Imagine what the movie would've been like if he did.", note: "-았으면: 'if (it had)…' · -을지: 'what it would be'" },
      { start: 7.2,  end: 8.54, ko: "나 앤트맨, 드디어 널 잡으러 왔어.", en: "I'm Ant-Man. I'm finally here to get you.", note: "-(으)러 오다: to come in order to do something" },
      { start: 8.54,  end: 9.96,  ko: "멍청한 자식. 네 발밑을 보라고.", en: "You idiot. Look under your feet.", note: "-라고: repeating a command for emphasis (rude tone)" },
      { start: 9.96, end: 10.38, ko: "뭐?", en: "What?", note: "뭐?: casual 'what?'", pitch: false },
      { start: 12.36, end: 13.8, ko: "앤트맨 뭐 하는 거야, 빨리 움직여!", en: "Ant-Man, what are you doing? Hurry up!", note: "뭐 하는 거야?: 'what are you doing?!' (frustrated)" },
      { start: 15.22, end: 15.82, ko: "포기하지 마!", en: "Don't give up!", note: "-지 마: casual 'don't…'", pitch: false }
    ]
  },
  {
    id: "blame-others",
    vocab: ["남 탓", "내 탓", "남의 잘못", "스스로에게"], // 받아쓰기 힌트: 틀리기 쉬운 고유명사·드문 단어만 (문장 전체는 X)
    title: "남 탓이오",
    subtitle: "Interview · A professor's life advice",
    level: "Intermediate · Polite + casual mixed",
    video: "videos/blame-others.mp4",
    poster: "videos/blame-others.jpg",
    sentences: [
      { start: 0.0,  end: 1.5, ko: "제가 저번에도 한번 말씀드렸지만", en: "As I mentioned once before,", note: "말씀드리다: humble form of 말하다 (to say) · -지만: but" },
      { start: 1.5, end: 2.56, ko: "뭐 하다가 안 됐어.", en: "Say you tried something and it didn't work out.", note: "-다가: 'while doing… (then something happened)'", pitch: false },
      { start: 2.64, end: 5.26, ko: "그러면 무조건 \"내 잘못인데 내가 좀 더 잘해야지.\"", en: "Then you always go, \"It's my fault. I should do better.\"", note: "-아야지: telling yourself you should do something" },
      { start: 5.52, end: 6.56, ko: "아니에요! 남의 잘못이에요.", en: "No! It's someone else's fault.", note: "남: other people · 잘못: fault, mistake" },
      { start: 6.68, end: 7.24, ko: "내 탓이 아니야!", en: "It's not my fault!", note: "탓: blame, fault · N이 아니다: is not N", pitch: false },
      { start: 7.5, end: 8.92, ko: "만약에 계속 내 탓을 하잖아요?", en: "If you keep blaming yourself,", note: "-잖아요?: used here to set up a situation ('say you…')" },
      { start: 9.08, end: 10.6, ko: "그러면 다른 일 할 때 또 실패했어.", en: "then you fail again at something else.", note: "-(으)ㄹ 때: when" },
      { start: 10.6, end: 12.84, ko: "그럼 또 내 탓을 해. 그럼 스스로에게 실망하게 돼.", en: "Then you blame yourself again, and you end up disappointed in yourself.", note: "-게 되다: to end up (doing/being)" },
      { start: 13.12, end: 13.66, ko: "그러면 안 돼!", en: "You can't do that!", note: "-(으)면 안 되다: must not" },
      { start: 14.16, end: 14.64, ko: "아~ 남 탓을 해!", en: "Ah~ so blame others!", note: "탓을 하다: to blame", pitch: false },
      { start: 14.74, end: 15.62, ko: "그렇지! 남 탓을 해!", en: "Exactly! Blame others!", note: "그렇지!: 'that's right!'" },
      { start: 16.22, end: 17.04, ko: "내가 잘못한 게 아니야!", en: "It's not like I did anything wrong!", note: "-(으)ㄴ 게 아니다: 'it's not that…'" },
      { start: 17.36, end: 19.44, ko: "그럼 만약에 선생님이 수업을 하시는데 학생들이 졸아요.", en: "So say a teacher is giving a class and the students doze off.", note: "-시-: shows respect to the subject (선생님) · 졸다: to doze off" },
      { start: 19.8, end: 20.3, ko: "쟤가 잘못이야!", en: "It's their fault!", note: "쟤: 'that person over there' (casual)" },
      { start: 20.56, end: 22.24, ko: "난 재밌게 했는데 듣는 학생이 잘못이야!", en: "I made it fun — it's the students' fault!", note: "-게: turns an adjective into an adverb (재밌다 → 재밌게)", pitch: false },
      { start: 23.4, end: 24.24, ko: "창문으로 던져 버려야죠.", en: "Gotta throw them out the window.", note: "-아 버리다: do completely · a joke" }
    ]
  },
  {
    id: "indie-studio",
    vocab: ["인디 개발사", "인디 게임사", "소크팝 콜렉티브", "네덜란드", "퀄리티", "모토"], // 받아쓰기 힌트: 틀리기 쉬운 고유명사·드문 단어만 (문장 전체는 X)
    title: "매달 게임을 찍어내는 미친 인디게임사",
    subtitle: "Games · Narration",
    level: "Upper-Intermediate · Casual narration",
    video: "videos/indie-studio.mp4",
    poster: "videos/indie-studio.jpg",
    sentences: [
      { start: 0.0,  end: 2.14, ko: "매달 게임을 찍어내는 미친 인디 개발사?", en: "A crazy indie studio that pumps out a game every month?", note: "찍어내다: to churn out (lit. to stamp out) · 매달: every month", pitch: false },
      { start: 2.32, end: 4.32,  ko: "네덜란드의 인디 게임사 소크팝 콜렉티브는", en: "Sokpop Collective, an indie game studio from the Netherlands,", note: "N의: possessive / 'of' · 은/는: topic marker" },
      { start: 4.32,  end: 6.78, ko: "짧지만 퀄리티 높은 게임으로 유명한 인디 게임사인데", en: "is known for short but high-quality games —", note: "N(으)로 유명하다: to be famous for N · -인데: sets up what comes next", pitch: false },
      { start: 6.78,  end: 8.02,  ko: "이들이 더 유명해진 이유는", en: "and the reason they became even more famous", note: "-아지다: to become · 이유는: the reason is" },
      { start: 8.02,  end: 13.0, ko: "보통 게임 하나 만들 때 몇 년씩 걸리는 다른 게임사와 달리 게임을 한 달에 하나씩 출시했다는 점임", en: "is that, unlike other studios that take years per game, they released one game every month", note: "N와 달리: unlike N · -씩: 'each, per' · -다는 점: 'the fact that'" },
      { start: 13.0, end: 17.24, ko: "이게 가능했던 이유는 총 4명의 개발자가 각자 4개월에 하나씩 게임을 만들고", en: "It worked because each of their 4 developers made a game every 4 months", note: "각자: each person, separately", pitch: false },
      { start: 17.24, end: 18.8, ko: "돌아가며 출시를 했기 때문인데", en: "and they took turns releasing them —", note: "-기 때문: because · 돌아가며: taking turns", pitch: false },
      { start: 18.8, end: 22.7, ko: "이는 한 사람의 개발자가 프로그래밍부터 아트까지 전부 혼자 할 줄 알아야 하고", en: "which means one developer has to handle everything alone, from programming to art,", note: "-(으)ㄹ 줄 알다: to know how to · N부터 N까지: from N to N" },
      { start: 22.7, end: 26.08, ko: "계속 참신한 아이디어를 떠올려야 하며 꾸준히 성실해야 가능한 구조임", en: "keep coming up with fresh ideas, and stay consistently diligent.", note: "-며: 'and' (written style) · -임: summary-style ending", pitch: false },
      { start: 26.08, end: 29.92, ko: "게다가 그런 능력과 열정이 있는 개발자를 4명이나 모아야 가능한 일이었기에", en: "On top of that, you'd need to gather four such skilled, passionate developers,", note: "-이나: 'as many as' (stresses a large number) · -기에: because (written)", pitch: false },
      { start: 29.92, end: 34.36, ko: "수많은 인디 개발자들이 이 게임사를 모토로 삼기도 했지만 실제로 따라 한 사례는 거의 없다고.", en: "so plenty of indie devs took them as a model, but apparently almost no one actually followed.", note: "N(으)로 삼다: to take as N · -기도 하다: 'did (also/indeed)' · -다고: trailing 'they say'", pitch: false }
    ]
  },
  {
    id: "wedding-custom",
    vocab: ["발바닥", "새댁", "새색시", "새신랑", "신랑", "제수씨"], // 받아쓰기 힌트: 틀리기 쉬운 고유명사·드문 단어만 (문장 전체는 X)
    title: "한국에 이런 풍습이 진짜 있었다고?!",
    subtitle: "Culture · Beating the groom's feet & a housewarming song",
    level: "Intermediate · Polite + casual mixed",
    video: "videos/wedding-custom.mp4",
    poster: "videos/wedding-custom.jpg",
    sentences: [
      { start: 0.0,  end: 3.6, ko: "나 나중에 오빠 발바닥 맞을 때 이 노래 부르려고.", en: "Later, when you get your feet whacked, I'm gonna sing this song.", note: "-(으)려고: 'I plan to' · 오빠: what women call an older man close to them", pitch: false },
      { start: 3.9,  end: 5.22,  ko: "그 전통이 원래 있는 거야?", en: "Is that actually a tradition?", note: "-는 거야?: casual question · 원래: originally, actually", pitch: false },
      { start: 5.54, end: 9.86,  ko: "나도 잘 몰라. 근데 이제 새색시 새신랑 이러면", en: "I don't really know either. But, like, when there's a new bride and groom,", note: "새색시/새신랑: new bride / new groom · 이러면: 'if it goes like this'", pitch: false },
      { start: 10.08,  end: 12.96, ko: "아! 우리 어? 새댁 저기 노래 들어야지, 이러면서", en: "people go, \"Oh! We've gotta hear — huh? — the new bride sing!\"", note: "새댁: newly married woman · 어?, 저기: hesitation fillers · -아야지: 'we should, of course' · 이러면서: 'saying this'", pitch: false },
      { start: 13.08, end: 14.76, ko: "아유, 못 불러요~ 이러면", en: "and if she says, \"Oh no, I can't sing~\"", note: "못 + verb: can't (lack of ability)" },
      { start: 15.6, end: 16.62, ko: "아~ 왜 못 불러?", en: "\"Aw, why can't you?\"", note: "부르다: to sing (a song), to call" },
      { start: 16.62, end: 18.02, ko: "아유, 저 노래 못해요.", en: "\"Oh, I'm really bad at singing.\"", note: "N(을) 못하다: to be bad at N" },
      { start: 18.02, end: 20.04, ko: "안 되겠다, 안 되겠다. 야, 신랑 잡아!", en: "\"This won't do, this won't do. Hey, grab the groom!\"", note: "안 되겠다: 'this won't work' · 신랑: groom" },
      { start: 20.04, end: 23.52, ko: "신랑 발 잡고, 야 이래도 안 불러? 이래도 안 불러?", en: "They grab the groom's feet — \"Still not gonna sing? Still not?\"", note: "-고: 'and then' · 이래도: even like this" },
      { start: 23.55, end: 26.28, ko: "그래서 이러다가, 아 알겠어요. 부를게요.", en: "So eventually it goes, \"Okay, okay. I'll sing.\"", note: "-다가: 'and then (it changes)' · -(으)ㄹ게요: 'I will' (promise to the listener)", pitch: false },
      { start: 27.14, end: 28.56, ko: "근데 그때 이제…", en: "But then…", note: "그때: at that moment", pitch: false },
      { start: 43.44, end: 44.92, ko: "제수씨, 이제 그만 불러도 돼요.", en: "You can stop singing now.", note: "-아도 되다: may, it's okay to · 제수씨: a man's word for his younger brother's (or friend's) wife · Video caption spells 되요, but 돼요 is correct", pitch: false },
      { start: 52.2, end: 52.94, ko: "그럼 이제 저희 가보겠습니다.", en: "Well then, we'll be going now.", note: "-겠습니다: formal, polite way to announce what you'll do", pitch: false },
      { start: 52.94, end: 54.88, ko: "아니, 좀 더 듣고 가세요.", en: "No, stay and listen a little longer.", note: "-고 가세요: 'do … before you go'" }
    ]
  },
  {
    id: "stardew-tapper",
    vocab: ["수액", "수액 채취기", "채집", "성장 촉진제", "비료", "술통", "사기적인"], // 받아쓰기 힌트: 틀리기 쉬운 고유명사·드문 단어만 (문장 전체는 X)
    title: "반드시 수액채취기를 만들어야 하는 이유",
    subtitle: "Game tips · Stardew Valley",
    level: "Intermediate · Fast narration",
    video: "videos/stardew-tapper.mp4",
    poster: "videos/stardew-tapper.jpg",
    sentences: [
      { start: 0.0,  end: 1.52, ko: "수액은 반드시 채집해야 합니다!", en: "You absolutely must collect sap!", note: "반드시: definitely, without fail · -아야 하다: must" },
      { start: 1.68, end: 3.8,  ko: "채집 4레벨부터 만들 수 있는 수액 채취기는", en: "The tapper, which you can craft from Foraging level 4,", note: "-(으)ㄹ 수 있다: can · N부터: from N", pitch: false },
      { start: 3.8,  end: 6.06,  ko: "수액을 채취하는 것도 생각보다 오래 걸리고", en: "takes longer than you'd think to collect sap,", note: "생각보다: more than expected · 걸리다: to take (time)" },
      { start: 6.06,  end: 8.5,  ko: "재료도 은근히 비싸서 안 만드는 경우가 있는데", en: "and its materials are surprisingly pricey, so some people skip it — but", note: "은근히: surprisingly, quietly · -는 경우: cases where", pitch: false },
      { start: 8.5,  end: 9.52,  ko: "무조건 만들어야 합니다!", en: "you have to make it, no matter what!", note: "무조건: no matter what", pitch: false },
      { start: 9.68,  end: 12.14, ko: "수액은 많은 돈을 벌 수 있게 해 주는 최고의 재료인데", en: "Sap is the best material for making lots of money —", note: "-게 해 주다: to let/help someone do · 돈을 벌다: to earn money", pitch: false },
      { start: 12.14, end: 14.26, ko: "초반부터 만들 수 있는 기본적인 비료부터", en: "from basic fertilizer you can make early on", note: "초반: the early stage", pitch: false },
      { start: 14.26, end: 17.78, ko: "작물이 자라는 속도를 빠르게 증가시켜 주는 성장 촉진제를 만들 수 있고", en: "to Speed-Gro, which makes your crops grow faster,", note: "-시키다: to make something happen", pitch: false },
      { start: 17.78, end: 21.68, ko: "농사 10레벨부터 제작할 수 있는 술통을 만들 때도 사용하는 사기적인 재료입니다!", en: "and it's even used for kegs from Farming level 10 — it's totally overpowered!", note: "사기적이다: gamer slang for 'overpowered' (lit. like cheating)", pitch: false }
    ]
  },
  {
    id: "salt-farm",
    vocab: ["절임배추", "폐염수", "김장철", "괴산", "충북", "도랑", "개울물", "소금기", "배춧잎"], // 받아쓰기 힌트: 틀리기 쉬운 고유명사·드문 단어만 (문장 전체는 X)
    title: "바다 없는 산골에 염전이 있습니다",
    subtitle: "Documentary · Turning 800 tons of cabbage brine into salt (first minute)",
    level: "Upper-Intermediate · News/documentary narration",
    video: "videos/salt-farm.mp4",
    poster: "videos/salt-farm.jpg",
    sentences: [
      { start: 0.0,  end: 2.04, ko: "여기 배추를 절이고 남은 짠물이 옵니다.", en: "Here comes the salty water left over from salting cabbage.", note: "절이다: to salt/pickle · -고 남다: to be left over after", pitch: false },
      { start: 2.16,  end: 5.08,  ko: "김장철 산지에서는 절임배추가 상자째 팔려 나가는데요.", en: "During kimchi-making season, salted cabbage sells by the boxful at the farms.", note: "김장철: kimchi-making season · -째: 'whole, as is' · -는데요: sets up the topic", pitch: false },
      { start: 5.28,  end: 7.82,  ko: "소금에 절여 씻어 둔 배추라 바로 김치를 담글 수 있죠.", en: "It's already salted and washed, so you can make kimchi right away.", note: "-아 두다: do in advance · 김치를 담그다: to make kimchi", pitch: false },
      { start: 8.12,  end: 10.72, ko: "그런 배추를 만들려면 진한 소금물에 푹 담가야 합니다.", en: "To make it, you have to soak the cabbage in strong brine.", note: "-(으)려면: 'in order to' · 푹: thoroughly", pitch: false },
      { start: 10.86, end: 13.46, ko: "배추가 빠져나간 통에는 소금물만 한가득 남고요.", en: "Once the cabbage is out, the tubs are left full of salt water.", note: "한가득: completely full · N만: only N", pitch: false },
      { start: 13.7, end: 15.82, ko: "남은 물의 소금기는 12퍼센트를 넘는데요.", en: "The salinity of that water is over 12 percent.", note: "소금기: saltiness · 넘다: to exceed", pitch: false },
      { start: 16.0, end: 17.48, ko: "바닷물보다 세 배 이상 짠 물이죠.", en: "That's more than three times saltier than seawater.", note: "N보다 ~배: '~ times more than N' · 이상: or more" },
      { start: 17.6, end: 20.32, ko: "절임배추를 계속 팔려면 이 짠물부터 치워야 합니다.", en: "To keep selling salted cabbage, they first have to get rid of this brine.", note: "N부터: N first · 치우다: to clear away", pitch: false },
      { start: 20.56, end: 22.78, ko: "가장 쉬운 길은 옆 도랑에 흘려보내는 겁니다.", en: "The easiest way is to pour it into the ditch nearby.", note: "가장: most · 흘려보내다: to let flow away", pitch: false },
      { start: 23.08, end: 25.46, ko: "그런데 물은 흘러가도 소금은 흙에 남죠.", en: "But even if the water flows away, the salt stays in the soil.", note: "-아도: even if · 은/는: contrasts water vs. salt", pitch: false },
      { start: 25.46, end: 28.24, ko: "흙이 짜지면 뿌리가 물을 빨아들이지 못하거든요.", en: "When the soil gets salty, roots can't absorb water.", note: "-아지다: to become · -지 못하다: can't · -거든요: explains why" },
      { start: 28.24, end: 30.36, ko: "물을 줘도 잎이 시들어 버립니다.", en: "Even with watering, the leaves wilt.", note: "-아 버리다: ends up (an unwanted result)", pitch: false },
      { start: 30.36, end: 32.38, ko: "도랑 끝의 개울물까지 짜지고요.", en: "Even the stream at the end of the ditch turns salty.", note: "N까지: even N", pitch: false },
      { start: 32.38, end: 35.68, ko: "괴산에서도 한때 개울로 흘러든 짠물이 골칫거리였습니다.", en: "In Goesan too, brine flowing into the streams was once a real headache.", note: "골칫거리: a headache, a nuisance · 한때: at one time", pitch: false },
      { start: 35.68, end: 38.1, ko: "그래서 짠물을 버리지 않고 큰 통에 모으죠.", en: "So instead of dumping it, they collect it in big tanks.", note: "-지 않고: instead of doing", pitch: false },
      { start: 38.1, end: 40.04, ko: "쓰고 나서 버려야 하는 소금물인데요.", en: "It's salt water that has to be thrown out after use.", note: "-고 나서: after doing", pitch: false },
      { start: 40.04, end: 41.46, ko: "이걸 폐염수라고 부릅니다.", en: "This is called waste brine.", note: "N(이)라고 부르다: to call it N" },
      { start: 41.46, end: 44.2, ko: "하지만 통에 담아 둔다고 폐염수가 줄지는 않죠.", en: "But storing it in tanks doesn't make it go away.", note: "-는다고 ~지는 않다: 'just because… doesn't mean…'", pitch: false },
      { start: 44.2, end: 46.76, ko: "배추는 김장철 내내 날마다 들어오니까요.", en: "Because cabbage keeps coming in every day all season.", note: "내내: throughout · -니까요: because (added after the main point)", pitch: false },
      { start: 46.76, end: 49.24, ko: "절임배추로 이름난 충북 괴산을 보면 알 수 있는데요.", en: "Look at Goesan in North Chungcheong, famous for salted cabbage.", note: "이름나다: to be famous · -(으)면 알 수 있다: you can tell if you…", pitch: false },
      { start: 49.24, end: 51.6, ko: "이 한 곳에서만 한 해 800톤씩 나왔습니다.", en: "This one place alone produced 800 tons a year.", note: "-에서만: only from · 한 해: one year" },
      { start: 51.6, end: 53.74, ko: "동네 수영장 하나를 채우고도 남는 양이죠.", en: "That's more than enough to fill a neighborhood swimming pool.", note: "-고도 남다: more than enough to", pitch: false },
      { start: 53.74, end: 56.04, ko: "그러자 폐염수를 걸러서 다시 쓰기 시작합니다.", en: "So they started filtering the waste brine and reusing it.", note: "-기 시작하다: to start doing · 거르다: to filter" },
      { start: 56.04, end: 58.44, ko: "먼저 떠다니는 배춧잎과 흙을 걸러 내고요.", en: "First, they filter out floating cabbage leaves and dirt.", note: "먼저: first · -아 내다: do completely (get it out)", pitch: false },
      { start: 58.44, end: 61.1, ko: "싱거워진 만큼 소금을 더 넣어 짠 정도를 맞추죠.", en: "Then they add salt to make up for what's been diluted.", note: "-(으)ㄴ 만큼: as much as · 맞추다: to adjust, match", pitch: false }
    ]
  }
];
