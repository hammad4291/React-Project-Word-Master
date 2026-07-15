import { useState, useEffect } from "react";
import "./App.css";

const ANSWER_LENGTH = 5;
const ROUNDS = 6;

function isLetter(letter) {
  return /^[a-zA-Z]$/.test(letter);
}

// turns ['E','L','I','T','E'] into {E: 2, L: 1, T: 1}
function makeMap(array) {
  const obj = {};
  for (let i = 0; i < array.length; i++) {
    obj[array[i]] = (obj[array[i]] || 0) + 1;
  }
  return obj;
}

export default function App() {
  const [word, setWord] = useState("");
  const [guesses, setGuesses] = useState(Array(ROUNDS).fill(""));
  const [statuses, setStatuses] = useState(Array(ROUNDS).fill(null)); // each entry: array of "correct"/"close"/"wrong" or null
  const [currentRow, setCurrentRow] = useState(0);
  const [currentGuess, setCurrentGuess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [done, setDone] = useState(false);
  const [won, setWon] = useState(false);
  const [invalidRow, setInvalidRow] = useState(null);

  useEffect(() => {
    fetch("https://words.dev-apis.com/word-of-the-day")
      .then((res) => res.json())
      .then((data) => {
        setWord(data.word.toUpperCase());
        setIsLoading(false);
        console.log(data.word);
      });
  }, []);

    useEffect(() => {
    function handleKeyDown(event) {
      if (done || isLoading) return;

      if (event.key === "Enter") {
        commit();
      } else if (event.key === "Backspace") {
        setCurrentGuess((g) => g.slice(0, -1));
      } else if (isLetter(event.key) && currentGuess.length < ANSWER_LENGTH) {
        setCurrentGuess((g) => g + event.key.toUpperCase());
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [done, isLoading, currentGuess, currentRow, word, guesses, statuses]);

  async function commit() {
    if (currentGuess.length !== ANSWER_LENGTH) return;

    setIsLoading(true);
    const res = await fetch("https://words.dev-apis.com/validate-word", {
      method: "POST",
      body: JSON.stringify({ word: currentGuess }),
    });
    const { validWord } = await res.json();
    setIsLoading(false);

    if (!validWord) {
      setInvalidRow(null);
      setTimeout(() => setInvalidRow(currentRow), 10);
      return;
    }

    const guessParts = currentGuess.split("");
    const wordParts = word.split("");
    const map = makeMap(wordParts);
    const rowStatuses = Array(ANSWER_LENGTH).fill("wrong");
    let allRight = true;

    for (let i = 0; i < ANSWER_LENGTH; i++) {
      if (guessParts[i] === wordParts[i]) {
        rowStatuses[i] = "correct";
        map[guessParts[i]]--;
      }
    }
    
    for (let i = 0; i < ANSWER_LENGTH; i++) {
      if (rowStatuses[i] === "correct") continue;
      if (map[guessParts[i]] > 0) {
        rowStatuses[i] = "close";
        map[guessParts[i]]--;
        allRight = false;
      } else {
        allRight = false;
      }
    }

    const newGuesses = [...guesses];
    newGuesses[currentRow] = currentGuess;
    setGuesses(newGuesses);

    const newStatuses = [...statuses];
    newStatuses[currentRow] = rowStatuses;
    setStatuses(newStatuses);

    setCurrentGuess("");

    if (allRight) {
      setDone(true);
      setWon(true);
      setTimeout(() => alert("you win"), 0);
    } else if (currentRow + 1 === ROUNDS) {
      setDone(true);
      setTimeout(() => alert(`you lose, the word was ${word}`), 0);
    } else {
      setCurrentRow(currentRow + 1);
    }
  }

  return (
    <div>
      <div className="navbar">
        <h1 className={won ? "brand winner" : "brand"}>Word Masters</h1>
      </div>

      <div className="scoreboard">
        {Array.from({ length: ROUNDS }).map((_, row) =>
          Array.from({ length: ANSWER_LENGTH }).map((_, col) => {
            // figure out what letter belongs in this box
            let letter = "";
            if (row === currentRow) {
              letter = currentGuess[col] || "";
            } else if (guesses[row]) {
              letter = guesses[row][col] || "";
            }

            const status = statuses[row] ? statuses[row][col] : "";
            const classes = ["scoreboard-letter"];
            if (status) classes.push(status);
            if (invalidRow === row) classes.push("invalid");

            return (
              <div key={`${row}-${col}`} className={classes.join(" ")}>
                {letter}
              </div>
            );
          })
        )}
      </div>

      <div className={isLoading ? "info-bar" : "info-bar hidden"}>
        <div className="spiral">↻</div>
      </div>
    </div>
  );
}