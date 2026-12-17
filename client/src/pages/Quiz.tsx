import { useState } from "react";
import { Link } from "react-router-dom";
import "./Quiz.css";

type Question = {
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
};

const questions: Question[] = [
  {
    prompt: "Какой крепёж лучше выбрать для соединения деревянных деталей?",
    options: [
      "Саморез по дереву",
      "Гайку без болта",
      "Плоскую шайбу",
      "Шайбу увеличенную",
    ],
    answer: 0,
    explanation:
      "Саморез по дереву предназначен для крепления деревянных деталей и обычно не требует предварительной гайки.",
  },
  {
    prompt: "Для чего обычно используют шайбу в резьбовом соединении?",
    options: [
      "Чтобы заменить болт",
      "Чтобы распределить нагрузку под головкой болта или гайкой",
      "Чтобы увеличить длину резьбы",
      "Чтобы соединить два провода",
    ],
    answer: 1,
    explanation:
      "Шайба распределяет нагрузку на поверхность и помогает защитить материал от повреждения.",
  },
  {
    prompt: "Что нужно подобрать к болту, чтобы создать резьбовое соединение?",
    options: ["Гвоздь", "Саморез", "Гайку подходящего размера", "Шайбу вместо гайки"],
    answer: 2,
    explanation:
      "Гайка должна соответствовать диаметру и шагу резьбы болта.",
  },
  {
    prompt: "Какой параметр особенно важно проверить при подборе гайки к болту?",
    options: [
      "Цвет упаковки",
      "Совпадение размера резьбы",
      "Длину головки самореза",
      "Количество шайб в коробке",
    ],
    answer: 1,
    explanation:
      "Несовпадение размера резьбы не позволит надёжно соединить гайку с болтом.",
  },
  {
    prompt: "Для какого крепежа чаще всего характерна плоская шляпка и отсутствие резьбы?",
    options: ["Гвоздь", "Гайка", "Шайба", "Болт"],
    answer: 0,
    explanation:
      "Гвоздь забивают в материал; в отличие от болта или самореза, у него обычно нет резьбы.",
  },
  {
    prompt: "Как правильно поступить, если крепёж будет использоваться на улице?",
    options: [
      "Не учитывать условия эксплуатации",
      "Выбрать материал и покрытие с учётом влаги и риска коррозии",
      "Всегда брать самый короткий крепёж",
      "Заменить крепёж пластиковой упаковкой",
    ],
    answer: 1,
    explanation:
      "Покрытие и материал влияют на устойчивость крепежа к коррозии. Учитывайте среду и рекомендации производителя.",
  },
  {
    prompt: "Что означает размер М8 у болта или гайки?",
    options: [
      "Длину изделия 8 сантиметров",
      "Номинальный диаметр метрической резьбы около 8 мм",
      "Количество изделий в упаковке",
      "Тип покрытия",
    ],
    answer: 1,
    explanation:
      "Обозначение M8 относится к метрической резьбе с номинальным диаметром 8 мм.",
  },
  {
    prompt: "Какой набор обычно используют для разъёмного соединения двух деталей?",
    options: [
      "Болт и подходящая гайка",
      "Только шайбу",
      "Два гвоздя без инструмента",
      "Только покрытие",
    ],
    answer: 0,
    explanation:
      "Болт с подходящей гайкой позволяет собрать разъёмное соединение; шайбу при необходимости добавляют для распределения нагрузки.",
  },
];

function getResultTitle(score: number) {
  if (score === questions.length) return "Мастер крепежа";
  if (score >= 6) return "Отличный результат";
  if (score >= 4) return "Хорошая база";
  return "Начало положено";
}

export function Quiz() {
  const [started, setStarted] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(
    () => Array(questions.length).fill(null)
  );

  const finished = started && questionIndex === questions.length;
  const score = answers.reduce<number>(
    (total, answer, index) =>
      total + (answer === questions[index].answer ? 1 : 0),
    0
  );
  const question = questions[questionIndex];
  const selectedAnswer = answers[questionIndex];

  function startQuiz() {
    setAnswers(Array(questions.length).fill(null));
    setQuestionIndex(0);
    setStarted(true);
  }

  function selectAnswer(optionIndex: number) {
    if (selectedAnswer !== null) return;

    setAnswers((previous) =>
      previous.map((answer, index) =>
        index === questionIndex ? optionIndex : answer
      )
    );
  }

  function goToNextQuestion() {
    if (selectedAnswer !== null) {
      setQuestionIndex((index) => index + 1);
    }
  }

  return (
    <main className="container im-quiz">
      <section className="im-quiz-hero">
        <span className="im-quiz-eyebrow">IRONMART / ПРОВЕРЬ СЕБЯ</span>
        <h1>Крепёжный вызов</h1>
        <p>
          Проверь, насколько хорошо ты разбираешься в крепёжных изделиях. Восемь
          коротких вопросов — и узнаешь свой уровень.
        </p>
        <div className="im-quiz-facts" aria-label="О викторине">
          <span>8 вопросов</span>
          <span>Один правильный ответ</span>
          <span>Без ограничения по времени</span>
        </div>
      </section>

      {!started && (
        <section className="im-quiz-intro">
          <div className="im-quiz-intro-icon" aria-hidden="true">
            IM
          </div>
          <div>
            <h2>Готов проверить знания?</h2>
            <p>
              Выбирай один вариант ответа. После каждого выбора увидишь
              правильный ответ и короткое объяснение. Результат можно будет
              пройти заново.
            </p>
          </div>
          <button className="im-quiz-primary" type="button" onClick={startQuiz}>
            Начать викторину <span aria-hidden="true">→</span>
          </button>
        </section>
      )}

      {started && !finished && (
        <section className="im-quiz-card" aria-labelledby="im-quiz-question">
          <div className="im-quiz-card-top">
            <span className="im-quiz-step">
              ВОПРОС {questionIndex + 1} <span>/ {questions.length}</span>
            </span>
            <span className="im-quiz-score">
              Счёт <strong>{score}</strong>
            </span>
          </div>

          <div
            className="im-quiz-progress"
            role="progressbar"
            aria-label="Прогресс викторины"
            aria-valuemin={0}
            aria-valuemax={questions.length}
            aria-valuenow={questionIndex + (selectedAnswer === null ? 0 : 1)}
          >
            <span
              style={{
                width: `${((questionIndex + (selectedAnswer === null ? 0 : 1)) / questions.length) * 100}%`,
              }}
            />
          </div>

          <h2 id="im-quiz-question">{question.prompt}</h2>
          <div className="im-quiz-options">
            {question.options.map((option, index) => {
              const isSelected = selectedAnswer === index;
              const isCorrect = question.answer === index;
              const showFeedback = selectedAnswer !== null;
              const stateClass = showFeedback
                ? isCorrect
                  ? "is-correct"
                  : isSelected
                    ? "is-wrong"
                    : ""
                : "";

              return (
                <button
                  className={`im-quiz-option ${stateClass}`}
                  type="button"
                  key={option}
                  onClick={() => selectAnswer(index)}
                  disabled={selectedAnswer !== null}
                  aria-pressed={isSelected}
                >
                  <span className="im-quiz-option-letter">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span>{option}</span>
                  {showFeedback && isCorrect && (
                    <span className="im-quiz-option-mark" aria-label="Верно">
                      ✓
                    </span>
                  )}
                  {showFeedback && isSelected && !isCorrect && (
                    <span className="im-quiz-option-mark" aria-label="Неверно">
                      ×
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {selectedAnswer !== null && (
            <div
              className={`im-quiz-feedback ${
                selectedAnswer === question.answer ? "is-correct" : "is-wrong"
              }`}
              role="status"
              aria-live="polite"
            >
              <strong>
                {selectedAnswer === question.answer
                  ? "Верно!"
                  : "Не совсем."}
              </strong>
              <p>{question.explanation}</p>
            </div>
          )}

          <div className="im-quiz-card-footer">
            <span>
              {selectedAnswer === null
                ? "Выбери один вариант ответа"
                : "Ответ принят"}
            </span>
            <button
              className="im-quiz-primary"
              type="button"
              onClick={goToNextQuestion}
              disabled={selectedAnswer === null}
            >
              {questionIndex === questions.length - 1
                ? "Узнать результат"
                : "Следующий вопрос"}
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>
      )}

      {finished && (
        <section className="im-quiz-result" aria-live="polite">
          <span className="im-quiz-result-badge">ВИКТОРИНА ЗАВЕРШЕНА</span>
          <div className="im-quiz-result-score">
            <strong>{score}</strong>
            <span>из {questions.length}</span>
          </div>
          <h2>{getResultTitle(score)}</h2>
          <p>
            {score === questions.length
              ? "Безупречно! Ты отлично ориентируешься в крепёжных изделиях."
              : score >= 6
                ? "Здорово! Ты уверенно разбираешься в основных видах крепежа."
                : score >= 4
                  ? "Неплохой результат. Ещё немного практики — и будет экспертный уровень."
                  : "Теперь ты знаешь больше, чем до начала викторины. Попробуй ещё раз!"}
          </p>

          <div className="im-quiz-result-actions">
            <button
              className="im-quiz-primary"
              type="button"
              onClick={startQuiz}
            >
              Пройти ещё раз <span aria-hidden="true">↻</span>
            </button>
            <Link className="im-quiz-secondary" to="/catalog">
              Перейти в каталог <span aria-hidden="true">→</span>
            </Link>
          </div>

          <details className="im-quiz-review">
            <summary>Посмотреть ответы</summary>
            <ol>
              {questions.map((item, index) => (
                <li key={item.prompt}>
                  <strong>{item.prompt}</strong>
                  <span
                    className={
                      answers[index] === item.answer
                        ? "im-quiz-review-correct"
                        : "im-quiz-review-wrong"
                    }
                  >
                    {answers[index] === item.answer
                      ? "Верно"
                      : `Твой ответ: ${item.options[answers[index] ?? 0]}`}
                  </span>
                  <span>Правильный ответ: {item.options[item.answer]}</span>
                </li>
              ))}
            </ol>
          </details>
        </section>
      )}
    </main>
  );
}
