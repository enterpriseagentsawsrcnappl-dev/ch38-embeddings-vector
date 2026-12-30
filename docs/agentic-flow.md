# Agentic flow

`RetrievalAgent` (app/agent.py) is a plain loop, not a LangGraph graph. The PRD has no workflow branch or approval gate, so a graph would add nothing.

```mermaid
stateDiagram-v2
  state "Mask and embed question" as Embed
  state "Search account vectors" as Search
  state "Filter by distance limit" as Filter
  state "Answer with closest document" as Answer
  state "Refuse" as Refuse
  [*] --> Embed
  Embed --> Search
  Search --> Filter
  Filter --> Answer : at least one hit within limit
  Filter --> Refuse : no hit within limit
  Answer --> [*]
  Refuse --> [*]
```

The trace in each response lists the steps taken. It contains no personal data, because the question is masked before it is embedded.
