export type Axis = "abstraction" | "initiation" | "finishing" | "leap" | "social";
export type Cutoff = "SILENT_DISCONNECT" | "DIRECT_CONFRONT" | "NEGOTIATE" | "ENDURE";

export const AXES: Axis[] = ["abstraction", "initiation", "finishing", "leap", "social"];
export const AXIS_META: Record<Axis, { label: string; short: string; low: string; high: string }> = {
  abstraction: { label: "추상화 속도", short: "구조 추출", low: "사례 축적형", high: "본질 직행형" },
  initiation: { label: "0→1 착수력", short: "착수", low: "검증 후 진입", high: "즉시 착수" },
  finishing: { label: "80→100 마감력", short: "마감", low: "80%에서 이탈", high: "끝까지 완결" },
  leap: { label: "소통 비약도", short: "압축 전송", low: "단계별 설명", high: "결론만 전송" },
  social: { label: "외부 인터페이스", short: "대외 에너지", low: "내부 충전형", high: "외부 충전형" },
};
export const CUTOFF_META: Record<Cutoff, { label: string; desc: string }> = {
  SILENT_DISCONNECT: { label: "무음 단절형", desc: "말없이 조용히 연결을 끊는다" },
  DIRECT_CONFRONT: { label: "정면 대응형", desc: "그 자리에서 분명하게 선을 긋는다" },
  NEGOTIATE: { label: "재협상형", desc: "조건을 다시 테이블에 올린다" },
  ENDURE: { label: "누적 인내형", desc: "참고 넘기다 한계에서 한 번에 터진다" },
};

export interface Option {
  text: string;
  w?: Partial<Record<Axis, number>>;
  cutoff?: Cutoff;
}
export interface Question {
  id: string;
  scene: string;
  prompt: string;
  options: Option[];
}

export const QUESTIONS: Question[] = [
  {
    id: "q1", scene: "프로젝트 킥오프", prompt: "새 프로젝트를 맡았다. 가장 먼저 하는 행동은?",
    options: [
      { text: "전체 구조도와 핵심 원리부터 그린다", w: { abstraction: 2, initiation: 1 } },
      { text: "일단 작게 만들어서 돌려본다", w: { initiation: 2 } },
      { text: "일정표와 체크리스트부터 짠다", w: { finishing: 2 } },
      { text: "관련된 사람들과 먼저 이야기를 나눈다", w: { social: 2 } },
    ],
  },
  {
    id: "q2", scene: "80% 지점", prompt: "프로젝트가 80% 완성됐다. 지금 내 상태는?",
    options: [
      { text: "머릿속은 이미 다음 아이디어로 넘어가 있다", w: { initiation: 2, finishing: -2 } },
      { text: "남은 20% 디테일을 다듬는 게 오히려 즐겁다", w: { finishing: 2 } },
      { text: "지겹지만 억지로라도 끝은 낸다", w: { finishing: 1 } },
      { text: "사람들에게 보여주고 피드백부터 받는다", w: { social: 2 } },
    ],
  },
  {
    id: "q3", scene: "낯선 분야", prompt: "처음 보는 분야의 문서를 읽어야 한다면?",
    options: [
      { text: "내가 아는 다른 분야의 패턴과 겹치는 지점부터 찾는다", w: { abstraction: 2 } },
      { text: "예제를 그대로 따라 해본다", w: { initiation: 1, finishing: 1 } },
      { text: "처음부터 끝까지 순서대로 꼼꼼히 읽는다", w: { finishing: 2, abstraction: -1 } },
      { text: "잘 아는 사람에게 핵심만 물어본다", w: { social: 2 } },
    ],
  },
  {
    id: "q4", scene: "회의실", prompt: "내가 설명하고 나면 자주 듣는 말은?",
    options: [
      { text: "\"잠깐, 그게 왜 그렇게 되는 거죠?\"", w: { leap: 2, abstraction: 1 } },
      { text: "\"설명이 정말 꼼꼼하네요\"", w: { leap: -2, finishing: 1 } },
      { text: "\"말을 재밌게 하시네요\"", w: { social: 2, leap: -1 } },
      { text: "회의에서는 거의 말을 안 하는 편이다", w: { leap: 1, social: -2 } },
    ],
  },
  {
    id: "q5", scene: "비효율 목격", prompt: "동료가 눈에 띄게 비효율적으로 일하고 있다.",
    options: [
      { text: "구조 자체를 바꾸는 방법을 제안한다", w: { abstraction: 1, leap: 1 } },
      { text: "겉으로는 맞춰주고 속으로는 조용히 평가한다", w: { leap: 2, social: -1 } },
      { text: "답답해서 그냥 내가 대신 해버린다", w: { initiation: 1, finishing: 1 } },
      { text: "분위기를 봐서 부드럽게 이야기한다", w: { social: 2 } },
    ],
  },
  {
    id: "q6", scene: "반복 업무", prompt: "같은 작업을 50번 반복해야 한다.",
    options: [
      { text: "자동화 스크립트나 템플릿부터 만든다", w: { abstraction: 2 } },
      { text: "묵묵히, 정확하게 처리한다", w: { finishing: 2 } },
      { text: "최대한 빨리 해치우고 다른 일로 넘어간다", w: { initiation: 1, finishing: -1 } },
      { text: "같이 할 사람을 찾는다", w: { social: 2 } },
    ],
  },
  {
    id: "q7", scene: "충전", prompt: "에너지가 가장 크게 충전되는 순간은?",
    options: [
      { text: "혼자 한 주제를 깊게 파고들 때", w: { social: -2, abstraction: 1 } },
      { text: "새로운 사람들과 어울릴 때", w: { social: 2 } },
      { text: "하나를 깔끔하게 끝냈을 때", w: { finishing: 2 } },
      { text: "아무도 안 해본 걸 시작할 때", w: { initiation: 2 } },
    ],
  },
  {
    id: "q8", scene: "설득", prompt: "상대가 내 아이디어를 이해하지 못한다.",
    options: [
      { text: "\"결론은 이거예요\" 하고 더 짧게 요약한다", w: { leap: 2 } },
      { text: "비유와 예시를 들어 다시 설명한다", w: { social: 1, leap: -1 } },
      { text: "단계별로 문서를 정리해서 보낸다", w: { finishing: 1, leap: -2 } },
      { text: "설득하지 않고 결과물로 보여준다", w: { initiation: 1, leap: 1, social: -1 } },
    ],
  },
  {
    id: "q9", scene: "데드라인", prompt: "마감이 촉박하다. 나의 전략은?",
    options: [
      { text: "핵심만 남기고 범위를 과감하게 자른다", w: { abstraction: 1, initiation: 1 } },
      { text: "밤을 새서라도 계획한 범위를 끝낸다", w: { finishing: 2 } },
      { text: "팀원들과 역할을 재조정한다", w: { social: 2 } },
      { text: "마감 직전에 몰아서 폭발적으로 처리한다", w: { initiation: 1, finishing: -1 } },
    ],
  },
  {
    id: "q10", scene: "새 도구", prompt: "업계에 새로운 기술·툴이 나왔다.",
    options: [
      { text: "원리를 파악하고 내 시스템에 어떻게 끼울지 그려본다", w: { abstraction: 2 } },
      { text: "바로 설치해서 써본다", w: { initiation: 2 } },
      { text: "충분히 검증될 때까지 기다린다", w: { finishing: 1, initiation: -1 } },
      { text: "커뮤니티 반응부터 살핀다", w: { social: 1 } },
    ],
  },
  {
    id: "q11", scene: "경계선", prompt: "누군가 선을 넘는 일이 반복된다면?",
    options: [
      { text: "아무 말 없이 조용히 거리를 둔다", cutoff: "SILENT_DISCONNECT", w: { leap: 1 } },
      { text: "그 자리에서 분명하게 말한다", cutoff: "DIRECT_CONFRONT" },
      { text: "따로 불러 관계의 조건을 다시 이야기한다", cutoff: "NEGOTIATE", w: { social: 1 } },
      { text: "웬만하면 참고 넘어간다", cutoff: "ENDURE" },
    ],
  },
  {
    id: "q12", scene: "팀 갈등", prompt: "팀 안에서 갈등이 생겼을 때 나의 첫 반응은?",
    options: [
      { text: "일단 물러나 혼자 정리할 시간을 갖는다", cutoff: "SILENT_DISCONNECT", w: { social: -1 } },
      { text: "문제를 바로 테이블 위에 올린다", cutoff: "DIRECT_CONFRONT", w: { initiation: 1 } },
      { text: "양쪽 이야기를 듣고 중재안을 만든다", cutoff: "NEGOTIATE", w: { social: 1 } },
      { text: "내가 조금 손해 봐도 갈등을 키우지 않는다", cutoff: "ENDURE" },
    ],
  },
];
