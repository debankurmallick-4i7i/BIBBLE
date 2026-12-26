import os
import unittest
from unittest.mock import patch

os.environ["GEMINI_API_KEY"] = "test-only-key"
os.environ["OPENROUTER_API_KEY"] = "test-only-key"

from app import ai_service


class AiRoutingTests(unittest.TestCase):
    def test_classifier_uses_whole_words_and_phrases(self):
        ai_service._nemotron_unavailable_until = 0.0
        general_models = [
            ai_service.MODEL_PRIMARY,
            ai_service.MODEL_GLM,
            ai_service.MODEL_GEMMA_OPENROUTER,
        ]
        self.assertEqual(
            ai_service.choose_models("chat", "The history is well documented."),
            general_models,
        )
        self.assertEqual(
            ai_service.choose_models("chat", "Explore a distant universe."),
            general_models,
        )
        self.assertEqual(
            ai_service.choose_models("chat", "Help me write a story."),
            [
                ai_service.MODEL_PRIMARY,
                ai_service.MODEL_NEMOTRON,
                ai_service.MODEL_GLM,
                ai_service.MODEL_GEMMA_OPENROUTER,
            ],
        )

    def test_nemotron_skipped_during_cooldown_after_failure(self):
        ai_service._nemotron_unavailable_until = 0.0
        with (
            patch.object(
                ai_service,
                "_stream_gemini_model",
                side_effect=RuntimeError("gemini temp fail"),
            ),
            patch.object(
                ai_service,
                "_stream_openrouter_model",
                side_effect=[
                    RuntimeError("404 unavailable"),
                    iter(["from-glm"]),
                ],
            ),
        ):
            result = list(
                ai_service.stream_gemini_response(
                    "Help me write a story.",
                    action="chat",
                )
            )

        self.assertEqual(result, ["from-glm"])
        self.assertEqual(
            ai_service.choose_models("chat", "Help me write a story."),
            [
                ai_service.MODEL_PRIMARY,
                ai_service.MODEL_GLM,
                ai_service.MODEL_GEMMA_OPENROUTER,
            ],
        )
        ai_service._nemotron_unavailable_until = 0.0

    def test_tool_actions_use_lightweight_route(self):
        self.assertEqual(
            ai_service.choose_models("refine", "Refine this passage."),
            [
                ai_service.MODEL_PRIMARY,
                ai_service.MODEL_GLM,
                ai_service.MODEL_GEMMA_OPENROUTER,
            ],
        )

    def test_successful_fallback_reports_the_model_that_completed(self):
        used_models = []
        with (
            patch.object(
                ai_service,
                "choose_models",
                return_value=[
                    ai_service.MODEL_GLM,
                    ai_service.MODEL_PRIMARY,
                ],
            ),
            patch.object(
                ai_service,
                "_stream_openrouter_model",
                side_effect=RuntimeError("test provider failure"),
            ),
            patch.object(
                ai_service,
                "_stream_gemini_model",
                return_value=iter(["completed"]),
            ),
        ):
            result = list(
                ai_service.stream_gemini_response(
                    "full prompt",
                    classification_prompt="current message",
                    on_model_used=lambda provider, model: used_models.append(
                        (provider, model)
                    ),
                )
            )

        self.assertEqual(result, ["completed"])
        self.assertEqual(
            used_models,
            [("google-gemini", ai_service.MODEL_PRIMARY)],
        )

    def test_openrouter_success_reports_openrouter_model(self):
        used_models = []
        with (
            patch.object(
                ai_service,
                "choose_models",
                return_value=[ai_service.MODEL_NEMOTRON],
            ),
            patch.object(
                ai_service,
                "_stream_openrouter_model",
                return_value=iter(["completed"]),
            ),
        ):
            result = list(
                ai_service.stream_gemini_response(
                    "full prompt",
                    on_model_used=lambda provider, model: used_models.append(
                        (provider, model)
                    ),
                )
            )

        self.assertEqual(result, ["completed"])
        self.assertEqual(
            used_models,
            [("openrouter", ai_service.MODEL_NEMOTRON)],
        )

    def test_classifier_receives_only_the_current_message(self):
        classified = []
        with (
            patch.object(
                ai_service,
                "choose_models",
                side_effect=lambda action, text: (
                    classified.append((action, text))
                    or [ai_service.MODEL_PRIMARY]
                ),
            ),
            patch.object(
                ai_service,
                "_stream_gemini_model",
                return_value=iter(["completed"]),
            ),
        ):
            list(
                ai_service.stream_gemini_response(
                    "previous story history\ncurrent message",
                    action="chat",
                    classification_prompt="current message",
                )
            )

        self.assertEqual(classified, [("chat", "current message")])


if __name__ == "__main__":
    unittest.main()
