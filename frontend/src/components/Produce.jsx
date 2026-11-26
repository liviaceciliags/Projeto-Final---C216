export function Produce({ category = "vegetables", className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 240 200"
      fill="none"
      aria-hidden="true"
    >
      <ellipse cx="120" cy="173" rx="68" ry="10" fill="#183e2412" />
      {category === "vegetables" && (
        <>
          <path
            d="M119 65C63 23 26 82 51 139c17 38 52 42 72 33 31 12 68-5 74-41 11-60-32-90-78-66Z"
            fill="#e65b43"
          />
          <path
            d="M120 66c-32-7-33-33-33-33 17 2 29 9 35 22 11-25 36-25 36-25-1 23-18 35-31 39l30 12-34-4-20 20 8-24-31 3 40-10Z"
            fill="#248246"
          />
          <path
            d="M68 100c-9 20-2 41 9 49"
            stroke="#ffac8e"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="m123 56 2-31"
            stroke="#34743c"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </>
      )}
      {category === "fruits" && (
        <>
          <circle cx="117" cy="111" r="67" fill="#f3b438" />
          <circle cx="155" cy="143" r="36" fill="#ffda6c" />
          <circle cx="155" cy="143" r="29" fill="#f5a821" />
          <path
            d="m155 114 0 58m-28-29h57m-49-20 41 40m0-40-41 40"
            stroke="#fff3bb"
            strokeWidth="3"
          />
          <path
            d="M117 48c-9-36 18-42 39-29-6 25-20 33-39 29Z"
            fill="#268e52"
          />
          <path
            d="m110 47 1-22"
            stroke="#486b34"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M64 92c6-15 16-24 26-28"
            stroke="#ffe29b"
            strokeWidth="8"
            strokeLinecap="round"
          />
        </>
      )}
      {category === "greens" && (
        <>
          <path
            d="M119 175c-47-9-72-39-66-63-31-36-11-61 18-54 3-41 36-49 54-18 34-35 67-12 59 18 38 14 29 47 4 62 4 37-32 58-69 55Z"
            fill="#55a966"
          />
          <path
            d="M120 173C83 146 66 107 84 92c-15-22 15-50 34-24 19-33 55-11 44 12 30 17 6 61-42 93Z"
            fill="#7ac983"
          />
          <path
            d="m120 173 1-90m-2 44-30-23m32 44 31-33"
            stroke="#d5efb0"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </>
      )}
      {category === "dairy" && (
        <>
          <path
            d="M83 60V34h64v26l18 24v83c0 9-8 15-16 15H81c-8 0-16-6-16-15V84l18-24Z"
            fill="#e4f0f3"
          />
          <path d="M82 32h66v17H82z" fill="#2b8198" />
          <path d="M66 99h99v55H66z" fill="#81bfd0" />
          <path
            d="M115 108c-6 9-16 17-16 25a16 16 0 0 0 32 0c0-8-10-16-16-25Z"
            fill="white"
          />
          <path
            d="m83 80-6 11v69"
            stroke="white"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </>
      )}
      {category === "pantry" && (
        <>
          <rect x="65" y="61" width="109" height="117" rx="26" fill="#dd9c3b" />
          <rect x="72" y="39" width="95" height="29" rx="6" fill="#477b45" />
          <path d="M68 99h104v50H68z" fill="#fff0bd" />
          <path
            d="M119 113c-16-25-28 5-8 13-9 20 11 30 15 11 25 6 23-24 3-15 10-19-8-27-10-9Z"
            fill="#b68532"
          />
          <path
            d="M82 79v12"
            stroke="#ffde84"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}
