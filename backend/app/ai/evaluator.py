from __future__ import annotations

from app.ai.retriever import RetrievalResult

UNCERTAINTY_PHRASES = [
    "我不确定",
    "可能",
    "也许",
    "我无法确认",
    "建议您咨询",
    "目前没有相关信息",
    "暂时无法回答",
    "不在我的知识范围",
]


class ConfidenceEvaluator:
    """Evaluates confidence of an AI response based on retrieval quality and response certainty.

    Formula: confidence = 0.6 * retrieval_score + 0.4 * response_certainty
    """

    def evaluate(
        self,
        retrieval_results: list[RetrievalResult],
        response_text: str,
    ) -> float:
        if not retrieval_results:
            return 0.2

        retrieval_score = sum(r.score for r in retrieval_results) / len(retrieval_results)

        has_uncertainty = any(phrase in response_text for phrase in UNCERTAINTY_PHRASES)
        response_certainty = 0.3 if has_uncertainty else 0.8

        confidence = 0.6 * retrieval_score + 0.4 * response_certainty
        return round(min(max(confidence, 0), 1), 2)
