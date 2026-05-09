# gemini-plan-reviewer-mcp

Claude가 세운 plan을 **Google Gemini에게 독립적으로 비판적 검토**받기 위한 MCP 서버입니다.
Claude Code(또는 Cowork) 안에서 `review_plan` tool 한 개를 노출하여, plan 텍스트를 Gemini에 보내고 구조화된 리뷰(verdict / strengths / critical issues / concerns / missing considerations / questions)를 돌려받습니다.

> "혼자 짜는 plan은 자기 가정에 갇히기 쉬우니, 다른 모델에게 한 번 더 두드려 맞아보자"가 이 서버의 존재 이유입니다.

## Features

- **단일 tool**: `review_plan` — plan을 Gemini로 보내 구조화된 리뷰 받기
- **모델 자동 폴백**: 기본 `gemini-2.5-pro`, 무료 한도 초과 시 `gemini-2.5-flash`로 자동 재시도
- **stdio 전송**: 표준 MCP stdio transport — Claude Code의 `claude mcp add`로 바로 등록 가능
- **Bun 런타임**: 별도 빌드 단계 없이 `bun run src/index.ts`만 있으면 동작

## Requirements

- [Bun](https://bun.sh) ≥ 1.1
- Google AI Studio에서 발급한 [Gemini API key](https://aistudio.google.com/apikey) (무료 티어 가능)

## Install

```sh
cd gemini-plan-reviewer-mcp
bun install
cp .env.example .env   # 그리고 GEMINI_API_KEY 채우기
```

`bun run src/index.ts` 가 정상 동작하는지 확인:

```sh
GEMINI_API_KEY=your-key bun run src/index.ts
# stderr: [gemini-plan-reviewer-mcp] ready on stdio (model: gemini-2.5-pro)
```

(stdio 입력 대기 상태로 멈추는 게 정상입니다. Ctrl+C로 종료)

## Claude Code에 등록

```sh
claude mcp add gemini-plan-reviewer \
  --env GEMINI_API_KEY=YOUR_KEY_HERE \
  -- bun run /절대경로/wrtn-assignment/gemini-plan-reviewer-mcp/src/index.ts
```

또는 `~/.claude.json`(또는 프로젝트의 `.mcp.json`)에 직접:

```json
{
  "mcpServers": {
    "gemini-plan-reviewer": {
      "command": "bun",
      "args": [
        "run",
        "/절대경로/wrtn-assignment/gemini-plan-reviewer-mcp/src/index.ts"
      ],
      "env": {
        "GEMINI_API_KEY": "YOUR_KEY_HERE"
      }
    }
  }
}
```

등록 후 Claude Code/Cowork를 재시작하면 `review_plan` tool이 사용 가능해집니다.

## Tool spec

### `review_plan`

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `plan` | string | yes | 검토할 plan 본문. 목표·단계·수정 파일·트레이드오프가 포함될수록 리뷰 품질이 올라갑니다. |
| `context` | string | no | plan을 평가하는 데 필요한 배경(코드 발췌, 제약, 컨벤션, 마감 등) |
| `focus` | string[] | no | 추가로 비중을 둘 영역. 예: `["security", "performance", "edge-cases"]` |
| `model` | string | no | Gemini 모델 오버라이드. 기본 `gemini-2.5-pro` |

리뷰는 항상 다음 7개 섹션을 갖는 마크다운으로 돌아옵니다:

1. Summary of my understanding
2. Verdict (Approve / Approve with changes / Needs rework / Reject)
3. Strengths
4. Critical issues (must fix before implementation)
5. Concerns (should address)
6. Missing considerations
7. Questions for the author

## Claude에게 사용시키기

가장 효과 보기 좋은 운영 방식은 Claude의 system prompt나 `CLAUDE.md`에 다음과 같은 한 줄을 추가하는 것입니다:

> 비자명한 plan을 확정하기 전에 항상 `review_plan` MCP tool로 Gemini에게 검토를 받고, 받은 critical issues는 plan에 반영하라.

Claude는 plan 작성 → `review_plan` 호출 → Gemini의 critical/concerns를 반영해 plan 수정 → 그 다음에 구현, 의 흐름을 따르게 됩니다.

## Models / 무료 티어 메모

- `gemini-2.5-pro` — 추론 품질 최상. AI Studio 무료 티어에서 사용 가능하지만 분당 요청 한도가 낮음.
- `gemini-2.5-flash` — 더 빠르고 한도가 큼. pro에서 429가 뜨면 이 서버가 자동으로 한 번 재시도합니다.

명시적으로 `model` 인자를 넘기면 자동 폴백은 비활성화됩니다(요청한 모델만 사용).

## Troubleshooting

- **`GEMINI_API_KEY env var is not set`** — `.env`에 키가 있는지, 또는 MCP 등록 시 `--env`/`env` 블록으로 전달했는지 확인.
- **`RESOURCE_EXHAUSTED` / 429** — pro 무료 한도 초과. 잠시 뒤 재시도하거나 `model: "gemini-2.5-flash"`로 명시.
- **빈 응답이 옵니다** — Gemini의 safety filter에 걸렸을 수 있음. plan 내용에 민감한 키워드가 있는지 확인하거나 모델을 바꿔서 재시도.

## Project layout

```
gemini-plan-reviewer-mcp/
├── package.json
├── tsconfig.json
├── .env.example
├── .gitignore
├── README.md
└── src/
    └── index.ts   # MCP 서버 본체 (≈ 220 lines)
```

## License

MIT
