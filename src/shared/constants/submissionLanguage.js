export const SUBMISSION_LANGUAGE_OPTIONS = [
    { value: 'c', label: 'C', monacoLanguage: 'c' },
    { value: 'cpp', label: 'C++', monacoLanguage: 'cpp' },
    { value: 'python', label: 'Python', monacoLanguage: 'python' }
];
export const SUBMISSION_LANGUAGE_STARTER_CODE = {
    c: `#include <stdio.h>

int main(void) {
    // Write your solution here

    return 0;
}
`,
    cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // Write your solution here

    return 0;
}
`,
    python: `def solve() -> None:
    # Write your solution here
    pass


if __name__ == "__main__":
    solve()
`
};
export function normalizeSubmissionLanguage(language) {
    const normalized = language?.trim().toLowerCase();
    if (normalized === 'c') {
        return 'c';
    }
    if (normalized === 'cpp' || normalized === 'c++' || normalized === 'cc') {
        return 'cpp';
    }
    if (normalized === 'python' || normalized === 'python3' || normalized === 'py') {
        return 'python';
    }
    return 'cpp';
}
export function getMonacoLanguage(language) {
    return SUBMISSION_LANGUAGE_OPTIONS.find((option) => option.value === language)?.monacoLanguage || 'cpp';
}
export function getStarterCode(language) {
    return SUBMISSION_LANGUAGE_STARTER_CODE[language];
}
export function formatSubmissionLanguage(language) {
    const normalized = language.trim().toLowerCase();
    if (normalized === 'c') {
        return 'C';
    }
    if (normalized === 'cpp' || normalized === 'c++' || normalized === 'cc') {
        return 'C++';
    }
    if (normalized === 'python' || normalized === 'python3' || normalized === 'py') {
        return 'Python';
    }
    return language;
}
