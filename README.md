# thirty_hours_261228 (서른 시간)

## JIRA
없음 (취미)

## 목적
사진에 가까운 화면으로 하는 짧은 3D 추리 방 탈출. 초자연 현상 없이 실제로 있을 법한 이야기. 20분 안팎을 목표로 한다.

## 현재 상태
2026-12-28 첫 판 완성. 비 오는 밤 시계 작업실 한 방, 자물쇠 세 개, 서류 열한 장, 보고서 다섯 문항, 힌트, 이어서 하기.
- 배포: https://yongbard.github.io/thirty-hours/ (레포 yongbard/thirty-hours, main push 하면 Actions 가 시험·빌드·배포)
- 남음: 실제 폰에서 프레임과 손가락 조작 확인, 소리 확인, 사람이 풀 때 걸리는 시간 확인(20분은 어림)

줄거리와 답 (답은 src/case.ts, 서류 글은 src/papers.ts)
- 보험 조사원이 연락이 끊긴 시계 수리공 한도식의 작업실을 살핀다. 오병석은 한도식에게 맡긴 8천만 원짜리 금 회중시계를 도둑맞았다고 접수했다.
- 사실: 한도식은 그 시계가 가짜인 것을 알고 장부에 없는 나무 시계(4483) 속에 숨긴 뒤 수술을 받으러 입원했다. 오병석은 빌려 간 카드로 밤에 들어와 금고를 열었지만 비어 있었다.
- 순서: 서랍 274(가게 번지) → 금고 0317(괘종시계 꼬리표 날짜) → 뒤판 열쇠 → 4483 나무 시계 → 회중시계 뒷면 번호 48231(감정서는 48213). 경비 단말기 7715(계약 번호 끝 네 자리). 멈춘 탁상시계 3:20 에서 서른 시간을 거스르면 목요일 21:20.

그래픽 방식
- 방을 이 PC 에서 경로 추적(빛이 튀는 길을 하나하나 계산하는 방법)으로 미리 그린다. 방 가운데에서 본 그림 여섯 장과 다가간 자리 그림 열한 장.
- 게임은 그 그림을 방 모양의 3D 뼈대에 비춘다. 그래서 폰에서도 가볍고, 다가갈 때 앞뒤 물건이 실제로 어긋나 움직인다.
- 실시간으로 그리는 것: 유리창 빗물, 먼지, 자물쇠 숫자, 화면 글자, 손에 든 회중시계, 색 보정.
- 한계: 방 안에서 마음대로 걸어 다닐 수는 없고 정해 둔 자리 사이만 오간다. 물건이나 조명을 바꾸면 다시 구워야 한다.

## 데이터
- 3D 모형·재질·바깥 풍경: Poly Haven (CC0). src/tools/fetch-assets.mjs 가 data/raw 에 받는다. 레포에는 구운 결과만 올린다.
- 글꼴: Gowun Batang, Nanum Pen Script (@fontsource, OFL)

## 모델(출처)
없음. 잡음 제거에 Intel Open Image Denoise 의 가중치(data/oidn/base.tza)를 굽는 때만 쓴다.

## 폴더 구조
```
src/
├── index.html, style.css   화면 뼈대와 모양
├── play.ts                 진행: 둘러보기, 다가가기, 서류, 자물쇠, 보고서, 처음과 끝
├── stage.ts                구운 그림을 뼈대에 비추기, 빗물, 먼지, 자물쇠 숫자, 회중시계, 색 보정
├── case.ts                 답, 할 일, 힌트, 보고서, 저장
├── papers.ts               서류 글과 그리기
├── sound.ts                합성 소리
├── spots.ts                카메라 자리와 장치 치수 (굽기와 게임이 같이 씀)
├── case.test.ts            답이 서류에 있는지, 끝까지 풀리는지
├── room.ts, bake.ts, bake.html   굽는 방 (배포에는 안 들어감)
├── public/baked/           구운 그림(2k, 1k), 뼈대, 회중시계
└── tools/                  fetch-assets(원본 받기), shoot(미리보기), bake(본 굽기), pack(줄이기), play(자동 플레이)
data/                       원본·구운 PNG·캡처 (git 제외)
conversations/              대화 기록 (git 제외)
```

## 실행
```
npm run dev                                     게임 http://localhost:5174
npm test ; npm run typecheck                    시험
node src/tools/play.mjs 1280x720                자동 플레이 (폰은 390x844)
NO_HMR=1 npx vite --port 5175                   굽기 전용 서버
node src/tools/bake.mjs 300 2048                본 굽기 (있는 그림은 건너뜀. 다시 구우려면 data/bake 의 그 PNG 를 지운다. 모두 20분쯤)
node src/tools/pack.mjs                         구운 것을 줄여 src/public/baked 에 두기
```

## 경로
- 로컬: C:\Users\USER\Desktop\yongbeom\thirty_hours_261228
- 서버: 없음
