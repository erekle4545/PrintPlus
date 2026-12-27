import { useEffect, useState } from 'react';
import useHttp from '@/store/hooks/http/useHttp.jsx';
import { deleteAlert, requestErrorAlert } from '@/store/hooks/global/useAlert.jsx';
import toast from '@/components/ui/feedback';

/** ოფშენების სია გვერდებით (ფერები, ზომები, მასალები...) */
const useOptionList = (endpoint) => {
    const http = useHttp();
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [pageSize, setPageSize] = useState(10);

    const fetchPage = async (target) => {
        setLoading(true);
        try {
            const { data } = await http.get(`${endpoint}?page=${target}`);
            if (!data.data.length && target > 1 && data.last_page < target) {
                setPage(Math.max(data.last_page, 1));
                return;
            }
            setRows(data.data);
            setTotal(data.total);
            setPageSize(data.per_page || 10);
        } catch (error) {
            requestErrorAlert(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPage(page);
    }, [page]);

    /** დამატების/განახლების შემდეგ სია პირველ გვერდზე ბრუნდება */
    const reloadFirst = () => (page === 1 ? fetchPage(1) : setPage(1));

    const save = async (data, editingId) => {
        setLoading(true);
        try {
            if (editingId) {
                await http.put(`${endpoint}/${editingId}`, data);
                toast.success('ჩანაწერი განახლდა!');
            } else {
                await http.post(endpoint, data);
                toast.success('ჩანაწერი დაემატა!');
            }
            reloadFirst();
            return true;
        } catch (error) {
            requestErrorAlert(error);
            return false;
        } finally {
            setLoading(false);
        }
    };

    const remove = (id) => deleteAlert(id, async () => {
        try {
            await http.delete(`${endpoint}/${id}`);
            await fetchPage(page);
        } catch (error) {
            requestErrorAlert(error);
        }
    });

    return { rows, loading, page, setPage, total, pageSize, save, remove };
};

export default useOptionList;
