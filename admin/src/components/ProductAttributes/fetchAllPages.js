const PARALLEL_REQUESTS = 4;

/**
 * სიის ყველა გვერდის წამოღება. სერვერი ერთ პასუხში მხოლოდ რამდენიმე ჩანაწერს აბრუნებს
 * (per_page-ს ყოველთვის არ ითვალისწინებს), ამიტომ დანარჩენი გვერდები last_page-ის მიხედვით მოგვაქვს.
 */
const fetchAllPages = async (http, endpoint, { onProgress, isCancelled } = {}) => {
    const getPage = async (page) => (await http.get(endpoint, { params: { page, per_page: 100 } })).data;

    const first = await getPage(1);
    const pages = [first.data ?? []];
    const lastPage = first.last_page ?? 1;
    const collect = () => {
        const seen = new Set();
        return pages.flat().filter((item) => item && !seen.has(item.id) && seen.add(item.id));
    };
    onProgress?.(collect());

    for (let start = 2; start <= lastPage; start += PARALLEL_REQUESTS) {
        if (isCancelled?.()) break;
        const batch = [];
        for (let page = start; page < start + PARALLEL_REQUESTS && page <= lastPage; page += 1) {
            batch.push(getPage(page));
        }
        pages.push(...(await Promise.all(batch)).map((response) => response.data ?? []));
        onProgress?.(collect());
    }

    return collect();
};

export default fetchAllPages;
