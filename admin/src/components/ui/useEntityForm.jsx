import { useContext, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Context } from '../../store/context/context';
import useHttp from '../../store/hooks/http/useHttp';
import { checkTranslate } from '../../store/hooks/useMix';
import { requestErrorAlert } from '../../store/hooks/global/useAlert';
import toast from './feedback';

/**
 * დამატება/რედაქტირების გვერდების საერთო ლოგიკა: ოფშენების და ჩანაწერის ჩატვირთვა,
 * ენის ცვლილება, ფოტოები, სტატუსი და შენახვა.
 *
 * resource   – API რესურსი და მისამართი (მაგ. 'product')
 * label      – სახელი შეტყობინებებში (მაგ. 'Product')
 * defaults   – ფორმის ველების საწყისი მნიშვნელობები
 * textKey    – ველი, რომელშიც რედაქტორის ტექსტი ინახება (undefined – რედაქტორის გარეშე)
 * getValues  – (data) => ჩატვირთული ჩანაწერიდან ფორმის მნიშვნელობები
 * getPayload – (values, { isEdit }) => დამატებითი ველები მოთხოვნისთვის
 * onLoad     – (data) ჩანაწერის ჩატვირთვისას
 * onReset    – ახალი ჩანაწერის ფორმის გასუფთავებისას
 */
const useEntityForm = ({ resource, label, defaults, textKey, getValues, getPayload, onLoad, onReset }) => {
    const http = useHttp();
    const { id } = useParams();
    const navigate = useNavigate();
    const { state } = useContext(Context);
    const requestId = useRef(0);

    const { control, handleSubmit, setValue, reset } = useForm({ defaultValues: defaults });
    const [options, setOptions] = useState({});
    const [text, setText] = useState('');
    const [status, setStatus] = useState(true);
    const [covers, setCovers] = useState([]);
    const [notTranslated, setNotTranslated] = useState(false);
    const [loading, setLoading] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const [saving, setSaving] = useState(false);
    const [savedCount, setSavedCount] = useState(0);

    const activeLang = state.form_active_lang;
    // სანამ ჩანაწერი არ ჩაიტვირთება, ფორმაში სხვა ჩანაწერის ან ენის მონაცემებია
    const canSave = !id || loaded;

    const loadOptions = () => {
        http.get(`options/${resource}`).then((response) => {
            if (response.status === 200) setOptions(response.data.data);
        }).catch((err) => {
            console.error(err);
        });
    };

    const loadItem = () => {
        const current = ++requestId.current;
        setLoading(true);
        setLoaded(false);
        http.get(`${resource}/${id}`, {
            params: { language_id: activeLang.activeLangId || null },
        }).then((response) => {
            // ენის სწრაფად გადართვისას მხოლოდ ბოლო პასუხი გამოიყენება
            if (current !== requestId.current || response.status !== 200) return;
            const data = response.data.data;
            setNotTranslated(data.info?.language_id !== activeLang.activeLangId);
            Object.entries(getValues(data)).forEach(([name, value]) => setValue(name, value ?? ''));
            if (textKey) setText(data.info?.[textKey] ?? '');
            setStatus(data.status === 1);
            setCovers(data.info?.covers ?? []);
            onLoad?.(data);
            setLoaded(true);
        }).catch((err) => {
            if (current === requestId.current) requestErrorAlert(err);
        }).finally(() => {
            if (current === requestId.current) setLoading(false);
        });
    };

    const save = (values) => {
        if (!canSave) return undefined;
        const selectedCovers = Array.isArray(state.selected_covers) ? state.selected_covers : null;
        const payload = {
            ...values,
            language_id: activeLang.activeLangId ?? 1,
            status: status ? 1 : 2,
            cover_id: selectedCovers ? selectedCovers.map((item) => item.id) : null,
            cover_type: selectedCovers ? selectedCovers.map((item) => item.coverType) : null,
            ...(textKey ? { [textKey]: text } : {}),
            ...getPayload?.(values, { isEdit: Boolean(id) }),
        };

        setSaving(true);
        return http.post(id ? `${resource}/update/${id}` : resource, payload).then((response) => {
            if (response.status !== 200) return;
            setSavedCount((count) => count + 1);
            toast.success(`${label} ${id ? 'Updated' : 'Created'}!`);
            if (!id) navigate(`/${resource}/edit/${response.data.id}`);
        }).catch(requestErrorAlert).finally(() => setSaving(false));
    };

    // სხვა ჩანაწერზე ან დამატებაზე გადასვლისას წინა ჩანაწერის მონაცემები არ უნდა დარჩეს
    useEffect(() => {
        requestId.current += 1;
        setLoading(false);
        reset(defaults);
        setText('');
        onReset?.();
        setCovers([]);
        setStatus(true);
        setNotTranslated(false);
    }, [id]);

    useEffect(() => {
        loadOptions();
        if (id) {
            loadItem();
        } else {
            reset(defaults);
            setText('');
            onReset?.();
        }
    }, [savedCount, activeLang, id]);

    return {
        id,
        lang: state.lang.code,
        control,
        setValue,
        options,
        text,
        setText,
        status,
        setStatus,
        covers,
        formProps: {
            onSubmit: handleSubmit(save),
            loading,
            saving,
            canSave,
            alert: checkTranslate(notTranslated, id, activeLang.label),
        },
    };
};

export default useEntityForm;
