/** The server answers in Georgian; here are the same messages as words of the dictionary */
const SERVER_MESSAGES: Record<string, string> = {
    'მონაცემები არასწორია': 'auth.wrong.credentials',
    'ელ. ფოსტა აუცილებელია': 'auth.email.required',
    'ელ. ფოსტა არასწორია': 'auth.email.invalid',
    'ეს ელ. ფოსტა უკვე დარეგისტრირებულია': 'auth.email.taken',
    'სახელი აუცილებელია': 'auth.name.required',
    'ტელეფონი აუცილებელია': 'auth.phone.required',
    'პაროლი აუცილებელია': 'auth.password.required',
    'პაროლები არ ემთხვევა': 'auth.password.mismatch',
    'სახელი არ უნდა აღემატებოდეს 255 სიმბოლოს': 'auth.name.long',
    'მობილური ნომრის ფორმატი არასწორია': 'auth.phone.invalid',
    'ელ-ფოსტის ფორმატი არასწორია': 'auth.email.invalid',
    'ეს ელ-ფოსტა უკვე გამოყენებულია': 'auth.email.taken',
    'ძველი პაროლი არასწორია': 'profile.password.wrong',
    'ახალი პაროლი არ უნდა ემთხვეოდეს ძველ პაროლს': 'profile.password.same',
    'პაროლი უნდა შეიცავდეს მინიმუმ 8 სიმბოლოს': 'profile.password.short',
};

export function getServerMessageKey(message?: string): string | undefined {
    return message ? SERVER_MESSAGES[message] : undefined;
}

/** Word of the dictionary for the answer of a failed request: the first wrong field, or what the server says */
export function getServerErrorKey(data: any, fallback: string): string {
    const [fieldMessage] = Object.values<string[]>(data?.errors ?? {})[0] ?? [];
    return getServerMessageKey(fieldMessage ?? data?.message) ?? fallback;
}
