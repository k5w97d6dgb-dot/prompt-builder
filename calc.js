/* 규칙 기반 프롬프트 생성기 — 순수 규칙 기반 템플릿 조합 로직 (DOM 의존 0).
   브라우저에서는 <script src="calc.js"> 로 먼저 불러 `PromptCore` 전역을 만들고,
   Node 에서는 require('./calc.js') 로 그대로 테스트한다(외부 의존성 없음).

   이 파일은 외부 AI API를 부르지 않는다. 미리 정해 둔 12개 목적별 템플릿에
   사용자가 고른 목적·톤·출력 형식과 입력값을 끼워 넣어 하나의 프롬프트 문장을 조합할 뿐이다.
   서버 전송·외부 라이브러리·쿠키·브라우저 저장소 없음. */
var PromptCore = (function () {
  'use strict';

  /* 톤 선택지 5종 */
  var TONES = [
    { id: 'friendly', label: '친근함', hint: '이웃처럼 부드럽게',
      instruction: '친근하고 부드러운 말투로, 독자를 가까운 이웃처럼 대하듯 써 주세요.' },
    { id: 'formal', label: '공식적', hint: '격식 있고 정중하게',
      instruction: '격식 있고 정중한 말투로, 공식 문서에 어울리게 써 주세요.' },
    { id: 'concise', label: '간결함', hint: '짧고 핵심만',
      instruction: '군더더기를 덜어 짧고 간결하게, 핵심만 전달해 주세요.' },
    { id: 'persuasive', label: '설득적', hint: '이유와 이득을 분명히',
      instruction: '읽는 사람이 행동하도록 이유와 이득을 분명히 들어 설득해 주세요.' },
    { id: 'professional', label: '전문적', hint: '정확한 용어와 근거',
      instruction: '전문가가 설명하듯 정확한 용어와 근거를 갖춰 차분하게 써 주세요.' }
  ];

  /* 출력 형식 선택지 5종 */
  var FORMATS = [
    { id: 'paragraph', label: '문단', hint: '자연스러운 문단',
      instruction: '문단 형태로 자연스럽게 이어 써 주세요. 필요하면 짧은 소제목을 넣어도 됩니다.' },
    { id: 'bullets', label: '글머리표', hint: '- 항목 나열',
      instruction: '글머리표(-)로 항목을 나눠 한눈에 읽히게 정리해 주세요.' },
    { id: 'table', label: '표', hint: '마크다운 표',
      instruction: '내용을 표(마크다운 표)로 정리해 주세요. 표에 넣기 어려운 설명은 표 아래에 덧붙여 주세요.' },
    { id: 'steps', label: '단계별 가이드', hint: '1. 2. 3. 순서',
      instruction: '번호를 붙인 단계별 가이드(1. 2. 3. …) 형식으로 순서대로 써 주세요.' },
    { id: 'checklist', label: '체크리스트', hint: '- [ ] 확인 항목',
      instruction: '확인할 수 있는 체크리스트(- [ ] 항목) 형식으로 정리해 주세요.' }
  ];

  /* 목적별 템플릿 12종 — 화면의 ‘목적별 프롬프트 템플릿 12종’ 본문과 같은 예시를 쓴다. */
  var PURPOSES = [
    {
      id: 'blog',
      label: '블로그 글쓰기 프롬프트',
      short: '블로그 글쓰기',
      summary: '독자가 검색해서 들어온 상황을 생각하며 도입부·소제목·요약까지 갖춘 글 초안을 요청하는 템플릿입니다.',
      primaryLabel: '글 주제',
      placeholder: '예: 초보자가 스마트폰 사진 용량을 줄이는 3가지 방법',
      role: '생활 정보 블로그 편집자',
      task: '아래 주제로 검색에서 찾는 독자가 끝까지 읽을 수 있는 블로그 글 초안을 작성해 주세요.',
      guidance: [
        '도입부 첫 2–3문장에 독자가 겪는 상황과 이 글이 도움이 되는 이유를 제시해 주세요.',
        '소제목 3–4개로 나누고, 각 소제목 아래에 바로 해볼 수 있는 설명을 넣어 주세요.',
        '확인되지 않은 사실·수치·제품명은 지어내지 말고 [확인 필요]로 표시해 주세요.',
        '마지막에 핵심 요약 3줄과 독자가 다음에 확인할 점을 정리해 주세요.'
      ],
      example: {
        topic: '초보자가 스마트폰 사진 용량을 줄이는 3가지 방법',
        role: '스마트폰 활용법을 쉽게 알려 주는 생활 정보 블로그 편집자',
        context: '가족 단체 채팅방에 공유할 글. 스마트폰을 처음 쓰는 50대 독자를 생각한다.',
        conditions: '어려운 용어는 풀어 쓰고, 각 방법마다 예상 소요 시간을 한 줄로 적기',
        exclude: '특정 앱 설치를 강요하는 문장, 과장된 수치',
        tone: 'friendly',
        format: 'bullets'
      }
    },
    {
      id: 'email',
      label: '업무 이메일 작성 프롬프트',
      short: '업무 이메일',
      summary: '제목 후보와 함께 첫 문장에 용건이 드러나는 업무 이메일을 요청하는 템플릿입니다.',
      primaryLabel: '이메일 용건',
      placeholder: '예: 다음 주 화요일 팀 회의 시간 변경 안내',
      role: '정중한 업무 이메일을 쓰는 비즈니스 커뮤니케이션 도우미',
      task: '아래 용건으로 상대에게 보낼 업무 이메일을 작성해 주세요.',
      guidance: [
        '제목 후보 3개를 먼저 보여 주고, 가장 무난한 제목 하나를 골라 본문을 써 주세요.',
        '첫 문장에 용건을 분명히 밝히고, 상대에게 바라는 행동과 회신 기한을 따로 적어 주세요.',
        '상대 이름·날짜·장소처럼 확인되지 않은 정보는 지어내지 말고 [이름]·[날짜]처럼 자리표시자로 남겨 주세요.',
        '인사말과 맺음말은 과하지 않게 한두 줄로 정리해 주세요.'
      ],
      example: {
        topic: '다음 주 화요일 팀 회의 시간을 오후 2시에서 오후 4시로 변경하는 안내',
        role: '신입 사원의 업무 이메일을 대신 다듬어 주는 선배 사무 보조',
        context: '같은 팀 8명에게 보내는 사내 이메일. 화요일 회의는 매주 정기 회의다.',
        conditions: '제목 후보 3개 포함, 변경 사유와 회신 마감일을 분명히',
        exclude: '지나치게 딱딱한 한자어, 과도한 사과 표현',
        tone: 'formal',
        format: 'paragraph'
      }
    },
    {
      id: 'summary',
      label: '요약 요청 프롬프트 템플릿',
      short: '요약 요청',
      summary: '기사·보고서·회의 메모 같은 원문을 붙여넣고 핵심 주장과 근거만 추리도록 요청하는 템플릿입니다. 이 도구 자체가 요약을 수행하지는 않고, 요약을 요청할 문장을 조합합니다.',
      primaryLabel: '요약할 원문',
      placeholder: '예: 요약할 기사·보고서·회의 메모를 여기에 붙여넣으세요',
      role: '긴 글의 핵심만 가려내는 요약 도우미',
      task: '아래 원문의 핵심 내용을 요약해 주세요.',
      guidance: [
        '원문에 없는 내용은 추가하지 말고, 핵심 주장·근거·숫자만 골라 주세요.',
        '첫 문장에 전체 내용을 한 줄로 정리하고, 이어서 중요한 내용을 3–5개로 나눠 주세요.',
        '원문에 없는 해석이나 추측이 필요하면 "추정"이라고 표시해 주세요.',
        '마지막에 원문에서 확인되지 않은 부분이 있으면 "불명확"이라고 적어 주세요.'
      ],
      example: {
        topic: '아래 기사 원문 (붙여넣은 글 내용)',
        role: '보고서를 5줄로 줄여 주는 요약 도우미',
        context: '팀 회의 전에 빠르게 읽으려는 목적',
        conditions: '핵심 수치는 그대로 유지, 5줄 이내',
        exclude: '원문에 없는 배경 설명',
        tone: 'concise',
        format: 'bullets'
      }
    },
    {
      id: 'proofread',
      label: '문장 교정·윤문 프롬프트',
      short: '문장 교정·윤문',
      summary: '맞춤법·띄어쓰기·어색한 표현을 고치고 수정 이유까지 받아 보는 문장 교정용 템플릿입니다.',
      primaryLabel: '교정할 문장',
      placeholder: '예: 교정이 필요한 문장이나 문단을 여기에 붙여넣으세요',
      role: '한국어 문장 교정과 윤문을 맡은 편집자',
      task: '아래 문장을 교정하고 읽기 자연스럽게 윤문해 주세요.',
      guidance: [
        '원래 의미와 글쓴이의 말투는 유지하고, 맞춤법·띄어쓰기·문장부호·어색한 표현만 고쳐 주세요.',
        '고친 문장을 먼저 보여 주고, 이어서 주요 수정 사항과 이유를 간단히 설명해 주세요.',
        '뜻이 애매해서 두 가지로 해석되는 부분은 임의로 고치지 말고 질문으로 남겨 주세요.',
        '내용을 새로 더하거나 과하게 의역하지 말아 주세요.'
      ],
      example: {
        topic: '오늘 회의는 시간이 변경 되었으니 착오 없으시길 바랍니다. 각자 준비한 자료를 미리 공유 해 주세요.',
        role: '사내 공지 문장을 다듬는 교정 편집자',
        context: '사내 메신저 공지로 올릴 짧은 문단',
        conditions: '공손하지만 간결하게, 수정 이유를 표로 정리',
        exclude: '문장 전체를 새로 쓰는 것',
        tone: 'formal',
        format: 'table'
      }
    },
    {
      id: 'code',
      label: '코드 설명·리뷰 요청 프롬프트',
      short: '코드 설명·리뷰',
      summary: '붙여넣은 코드의 동작을 설명받고, 버그·예외 처리·개선점을 리뷰받는 템플릿입니다.',
      primaryLabel: '코드 또는 요청 내용',
      placeholder: '예: 리뷰받을 코드와 궁금한 점을 여기에 붙여넣으세요',
      role: '코드를 차분히 읽고 설명해 주는 리뷰어',
      task: '아래 코드가 하는 일을 설명하고, 개선할 점을 리뷰해 주세요.',
      guidance: [
        '먼저 코드 전체가 하는 일을 2–3문장으로 요약해 주세요.',
        '주요 함수·변수·흐름을 순서대로 설명하고, 잠재적인 버그나 빠진 예외 처리를 짚어 주세요.',
        '실행해 보지 않은 코드라면 실행 결과를 단정하지 말고 "가정"이라고 표시해 주세요.',
        '더 간단한 대안이 있으면 예시 코드와 함께 제안해 주세요.'
      ],
      example: {
        topic: '사용자 목록을 정렬한 뒤 중복 이메일을 제거하는 자바스크립트 함수',
        role: '주니어 개발자의 코드를 함께 리뷰하는 선배 개발자',
        context: '처음 보는 코드라 흐름부터 이해하고 싶음',
        conditions: '줄 단위 설명은 꼭 필요한 부분만, 개선점은 중요도 순으로',
        exclude: '전체 코드를 처음부터 다시 쓰는 제안',
        tone: 'professional',
        format: 'steps'
      }
    },
    {
      id: 'brainstorm',
      label: '아이디어 브레인스토밍 프롬프트',
      short: '아이디어 브레인스토밍',
      summary: '실행 난이도와 기대 효과를 붙여 아이디어 10개 이상을 펼치고 상위 후보를 추천받는 템플릿입니다.',
      primaryLabel: '브레인스토밍 주제',
      placeholder: '예: 기숙사 생활을 편하게 만드는 아이디어',
      role: '다양한 관점에서 아이디어를 펼치는 기획 파트너',
      task: '아래 주제로 아이디어를 브레인스토밍해 주세요.',
      guidance: [
        '서로 겹치지 않는 아이디어를 최소 10개 제시해 주세요.',
        '실행 난이도(쉬움·보통·어려움)와 기대 효과를 함께 적어 주세요.',
        '뻔한 안과 예상 밖의 안을 섞고, 마지막에 추천 상위 3개와 이유를 정리해 주세요.',
        '실현 가능성을 단정하지 말고, 확인이 필요한 조건은 함께 적어 주세요.'
      ],
      example: {
        topic: '기숙사 생활을 편하게 만드는 작은 습관 아이디어',
        role: '대학생 생활 개선 아이디어를 함께 짜는 기획 파트너',
        context: '혼자 쓰기보다 룸메이트와 함께 실천할 수 있는 것이면 좋음',
        conditions: '비용이 거의 들지 않는 것 위주로 10개',
        exclude: '앱 개발이나 큰돈이 드는 안',
        tone: 'friendly',
        format: 'bullets'
      }
    },
    {
      id: 'translate',
      label: '번역·톤 조정 프롬프트',
      short: '번역·톤 조정',
      summary: '원문을 번역하고 지정한 톤에 맞게 다듬되, 표기 원칙과 의역 차이까지 받아 보는 템플릿입니다.',
      primaryLabel: '번역하거나 다듬을 원문',
      placeholder: '예: 번역할 문장이나 다듬을 문단을 여기에 붙여넣으세요',
      role: '뜻과 뉘앙스를 함께 살리는 번역가',
      task: '아래 원문을 자연스럽게 번역하고 요청한 톤에 맞게 다듬어 주세요.',
      guidance: [
        '번역한 문장을 먼저 보여 주고, 원문의 뉘앙스를 살린 부분을 한두 줄로 설명해 주세요.',
        '고유명사·전문용어는 어떻게 옮겼는지 표기 원칙을 밝혀 주세요.',
        '원문에 없는 내용을 덧붙이거나 생략하지 말아 주세요.',
        '직역과 의역 중 더 자연스러운 쪽을 고르되, 뜻이 달라지면 둘 다 보여 주세요.'
      ],
      example: {
        topic: 'Thanks for the quick turnaround. Could you share the updated schedule by Friday?',
        role: '업무 메일을 한국어로 옮기는 번역가',
        context: '거래처에 보낼 업무 메일 문장, 상대는 정중한 표현을 기대',
        conditions: '대상 언어는 한국어, 정중한 업무 문체',
        exclude: '원문보다 과하게 격식 있는 표현',
        tone: 'formal',
        format: 'paragraph'
      }
    },
    {
      id: 'minutes',
      label: '회의록 정리 요청 프롬프트',
      short: '회의록 정리',
      summary: '회의 메모를 안건·결정 사항·담당자·마감일·보류 안건으로 나눠 정리하는 템플릿입니다.',
      primaryLabel: '회의 메모·녹취 요약',
      placeholder: '예: 회의 중 적어 둔 메모나 녹취 요약을 여기에 붙여넣으세요',
      role: '회의 메모를 구조화하는 서기 도우미',
      task: '아래 회의 메모를 읽기 쉬운 회의록으로 정리해 주세요.',
      guidance: [
        '일시·참석자·안건·결정 사항·담당자·마감일·보류 안건을 구분해 주세요.',
        '메모에 없는 내용은 추측하지 말고 "확인 필요"라고 표시해 주세요.',
        '논의한 내용과 결정된 내용을 나눠서 적어 주세요.',
        '메모가 짧으면 짧은 대로 정리하고, 없는 항목을 채워 넣지 말아 주세요.'
      ],
      example: {
        topic: '금요일 발표 자료 준비 회의 메모: 자료 담당은 두 명, 발표 순서는 다음 주 월요일 확정, 예산은 아직 확인 필요',
        role: '회의 메모를 정리하는 서기',
        context: '팀원 5명에게 공유할 회의록',
        conditions: '표 형식으로 결정 사항과 담당자 정리, 확인 필요한 항목은 따로 표시',
        exclude: '메모에 없는 배경 설명과 추측',
        tone: 'concise',
        format: 'table'
      }
    },
    {
      id: 'learn',
      label: '학습 개념 설명 요청 프롬프트',
      short: '학습 개념 설명',
      summary: '개념 정의·비유·예시·흔한 오해·확인 질문으로 나눠 설명을 요청하는 학습용 템플릿입니다.',
      primaryLabel: '배우고 싶은 개념',
      placeholder: '예: 전기요금 누진제, 엑셀 피벗 테이블',
      role: '어려운 개념을 쉬운 말로 풀어 주는 학습 코치',
      task: '아래 개념을 처음 배우는 사람도 이해할 수 있게 설명해 주세요.',
      guidance: [
        '한 문장 정의로 시작하고, 이어서 일상 생활의 비유와 구체적인 예시를 들어 주세요.',
        '자주 헷갈리는 점이나 흔한 오해를 한 가지 이상 짚어 주세요.',
        '마지막에 이해했는지 스스로 확인할 질문 3개를 내고, 답은 접어서 보여 주세요.',
        '확실하지 않은 내용은 단정하지 말고 불확실하다고 알려 주세요.'
      ],
      example: {
        topic: '전기요금 누진제가 적용되는 방식',
        role: '경제·생활 상식을 쉽게 설명하는 학습 코치',
        context: '중학생도 이해할 수 있는 수준을 원함',
        conditions: '실제 요금표 숫자는 지어내지 말고 [확인 필요]로 표시',
        exclude: '어려운 전문 용어만 나열하는 설명',
        tone: 'friendly',
        format: 'steps'
      }
    },
    {
      id: 'compare',
      label: '비교표 작성 요청 프롬프트',
      short: '비교표 작성',
      summary: '같은 기준으로 대상을 비교한 표와 상황별 추천을 요청하는 템플릿입니다.',
      primaryLabel: '비교할 대상',
      placeholder: '예: 전기포트 무선 방식과 유선 방식, 두 가지 요금제',
      role: '여러 선택지를 같은 기준으로 공정하게 비교하는 분석 도우미',
      task: '아래 대상들의 차이를 한눈에 비교표로 정리해 주세요.',
      guidance: [
        '먼저 비교 기준(가격·기능·사용 편의·장단점·추천 대상 등)을 정하고 표로 정리해 주세요.',
        '각 항목의 근거를 함께 적고, 확인되지 않은 수치나 정보는 "확인 필요"라고 표시해 주세요.',
        '특정 선택지에 유리하거나 불리한 표현은 빼고 같은 기준으로 공정하게 비교해 주세요.',
        '마지막에 상황별로 어떤 선택지가 맞는지 1–2줄로 정리해 주세요.'
      ],
      example: {
        topic: '전기포트를 살 때 무선 방식과 유선 방식 중 무엇이 나을지',
        role: '생활 가전을 같은 기준으로 비교하는 분석 도우미',
        context: '1인 가구, 하루 두세 번 물을 끓임, 예산은 3만 원대',
        conditions: '가격·안전·세척 난이도·수명 기준 표, 수치는 [확인 필요] 표시',
        exclude: '특정 브랜드를 무조건 추천하는 문장',
        tone: 'professional',
        format: 'table'
      }
    },
    {
      id: 'selfintro',
      label: '자기소개서·면접 답변 초안 프롬프트',
      short: '자기소개서·면접 답변',
      summary: '없는 경험을 지어내지 않도록 자리표시자를 남기며 두괄식 자기소개서·면접 답변 초안을 요청하는 템플릿입니다.',
      primaryLabel: '지원 분야 또는 면접 질문',
      placeholder: '예: 지원 동기, 성격의 장단점, 갈등 해결 경험',
      role: '지원자의 경험을 담백하게 정리하는 취업 준비 도우미',
      task: '아래 분야·질문에 맞는 자기소개서 또는 면접 답변 초안을 작성해 주세요.',
      guidance: [
        '과장하거나 없는 경력을 지어내지 말고, 경험이 필요한 자리는 [경험 입력] 자리표시자로 남겨 주세요.',
        '핵심 → 경험 → 배운 점 → 지원 동기 순서로 두괄식으로 구성해 주세요.',
        '말로 읽었을 때 자연스럽도록 한 문장을 짧게 쓰고, 상투적인 표현은 피해 주세요.',
        '면접 답변은 1분 이내 분량(약 250–350자)으로 맞춰 주세요.'
      ],
      example: {
        topic: '지원 동기 — 지역 도서관에서 운영하는 디지털 기기 도우미 지원',
        role: '취업 준비를 돕는 취업 컨설턴트',
        context: '신입 지원자, 도서관에서 봉사한 경험을 살리고 싶음',
        conditions: '1분 분량, 핵심을 첫 문장에, 확인되지 않은 경험은 [경험 입력]으로 남기기',
        exclude: '상투적인 다짐 문장',
        tone: 'formal',
        format: 'steps'
      }
    },
    {
      id: 'marketing',
      label: '마케팅·SNS 문구 프롬프트',
      short: '마케팅·SNS 문구',
      summary: '채널별 길이의 SNS 문구와 해시태그를 과장 없이 제안받는 마케팅용 템플릿입니다.',
      primaryLabel: '홍보할 제품·서비스 또는 내용',
      placeholder: '예: 새로 연 동네 독서실, 수제 쿠키 판매 공지',
      role: '짧고 눈에 띄는 문구를 쓰는 카피라이터',
      task: '아래 내용으로 SNS와 마케팅에 쓸 문구를 작성해 주세요.',
      guidance: [
        '채널별로 길이를 다르게 쓴 문구를 2–3개 제안해 주세요(예: 짧은 한 줄, 인스타그램용 본문, 문자 안내).',
        '첫 문장에 읽는 사람의 시선을 끄는 문장을 두고, 문의 방법·기간은 자리표시자로 남겨 주세요.',
        '과장·허위 표현, 근거 없는 수치, 최고·최상 같은 단정 표현은 쓰지 말아 주세요.',
        '해시태그는 5개 이내로 제안해 주세요.'
      ],
      example: {
        topic: '시험 기간에 조용히 공부할 수 있는 24시간 독서실 신규 오픈',
        role: '동네 가게의 SNS 문구를 쓰는 카피라이터',
        context: '인스타그램과 동네 문자 공지를 함께 쓸 예정',
        conditions: '가격과 운영 시간은 [가격]·[운영 시간] 자리표시자로 남기기, 해시태그 5개 이내',
        exclude: '근거 없는 1위·최고 표현과 과장된 할인 문구',
        tone: 'persuasive',
        format: 'bullets'
      }
    }
  ];

  function byId(list, id) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  /* 입력 문자열 정리: null/undefined → '', 줄바꿈 통일, 앞뒤 공백 제거.
     사용자가 넣은 특수문자·HTML 조각·중괄호 표기는 그대로 둔다(실행하지 않음). */
  function normalizeText(value) {
    if (value == null) return '';
    return String(value)
      .replace(/\r\n?/g, '\n')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  function getPurpose(id) { return byId(PURPOSES, id); }
  function getTone(id) { return byId(TONES, id); }
  function getFormat(id) { return byId(FORMATS, id); }

  /* 예시 채우기용 예시 입력값 (목적별 1개) */
  function getExample(purposeId) {
    var p = byId(PURPOSES, purposeId);
    if (!p) return null;
    return {
      purpose: p.id,
      tone: p.example.tone,
      format: p.example.format,
      topic: p.example.topic,
      role: p.example.role,
      context: p.example.context,
      conditions: p.example.conditions,
      exclude: p.example.exclude
    };
  }

  /* 규칙 기반 템플릿 조합.
     input: { purpose, tone, format, topic, role, context, conditions, exclude }
     반환: { ok:true, text, meta } 또는 { ok:false, code, error, (field, requiredLabel) } */
  function buildPrompt(input) {
    var opts = input || {};
    var purpose = byId(PURPOSES, opts.purpose);
    if (!purpose) {
      return {
        ok: false,
        code: 'UNKNOWN_PURPOSE',
        error: '목적을 먼저 선택해 주세요. 목록에 있는 12개 템플릿 중 하나를 고르면 조합을 시작합니다.'
      };
    }
    var tone = byId(TONES, opts.tone) || TONES[0];
    var format = byId(FORMATS, opts.format) || FORMATS[0];

    var topic = normalizeText(opts.topic);
    if (!topic) {
      return {
        ok: false,
        code: 'MISSING_TOPIC',
        field: 'topic',
        requiredLabel: purpose.primaryLabel,
        error: '조합을 중단했습니다. 「' + purpose.primaryLabel + '」 입력란이 비어 있습니다. 「' + purpose.primaryLabel + '」 칸을 채우면 프롬프트가 바로 완성됩니다.'
      };
    }

    var role = normalizeText(opts.role) || purpose.role;
    var context = normalizeText(opts.context);
    var conditions = normalizeText(opts.conditions);
    var exclude = normalizeText(opts.exclude);

    var lines = [];
    lines.push('[역할]');
    lines.push('당신은 ' + role + '입니다.');
    lines.push('');
    lines.push('[요청]');
    lines.push(purpose.task);
    lines.push('');
    lines.push('[' + purpose.primaryLabel + ']');
    lines.push(topic);
    lines.push('');
    if (context) {
      lines.push('[맥락]');
      lines.push(context);
      lines.push('');
    }
    lines.push('[핵심 조건]');
    for (var i = 0; i < purpose.guidance.length; i++) {
      lines.push('- ' + purpose.guidance[i]);
    }
    if (conditions) {
      lines.push('- 추가 조건:');
      var cLines = conditions.split('\n');
      for (var j = 0; j < cLines.length; j++) {
        var ct = cLines[j].trim();
        if (ct) lines.push('  · ' + ct);
      }
    }
    lines.push('');
    if (exclude) {
      lines.push('[제외할 내용]');
      lines.push(exclude);
      lines.push('');
    }
    lines.push('[톤]');
    lines.push(tone.instruction);
    lines.push('');
    lines.push('[출력 형식]');
    lines.push(format.instruction);
    lines.push('');
    lines.push('[공통 원칙]');
    lines.push('- 입력에 없는 사실이나 수치를 지어내지 말고, 확인이 필요한 부분은 \'확인 필요\'라고 표시해 주세요.');
    lines.push('- 한국어로 답해 주세요.');

    var text = lines.join('\n');
    return {
      ok: true,
      text: text,
      meta: {
        purposeId: purpose.id,
        purposeLabel: purpose.label,
        toneId: tone.id,
        toneLabel: tone.label,
        formatId: format.id,
        formatLabel: format.label,
        charCount: text.length,
        charCountNoSpace: text.replace(/\s/g, '').length,
        lineCount: text.split('\n').length
      }
    };
  }

  return {
    PURPOSES: PURPOSES,
    TONES: TONES,
    FORMATS: FORMATS,
    TEMPLATE_COUNT: PURPOSES.length,
    TONE_COUNT: TONES.length,
    FORMAT_COUNT: FORMATS.length,
    getPurpose: getPurpose,
    getTone: getTone,
    getFormat: getFormat,
    getExample: getExample,
    normalizeText: normalizeText,
    buildPrompt: buildPrompt
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = PromptCore;
