import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Button, Card, Col, DatePicker, Form, Input, Modal, Row, Select, Space, Table } from "antd";
import { ClearOutlined, DeleteOutlined, PlusOutlined, ReloadOutlined, SearchOutlined, TranslationOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { Context } from "../../store/context/context";
import LangData from "../../language/langs/formLangData.json";
import useHttp from "../../store/hooks/http/useHttp";
import toast, { feedback } from "../../components/ui/feedback";
import { FieldBlock } from "../../components/ui/FormFields";

/** უჯრედი, რომელიც ორმაგი დაჭერით რედაქტირდება: Enter/გარეთ დაჭერა ინახავს, Esc აუქმებს */
const EditableCell = ({ value, options, onSave }) => {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(value);
    const finished = useRef(false);

    const start = () => {
        finished.current = false;
        setDraft(value);
        setEditing(true);
    };

    const finish = (next, save = true) => {
        if (finished.current) return;
        finished.current = true;
        setEditing(false);
        if (save && next !== value) onSave(next);
    };

    if (!editing) {
        const text = options ? options.find((item) => item.value === value)?.label : value;
        return (
            <div
                className="editable-cell"
                role="button"
                tabIndex={0}
                title="რედაქტირებისთვის დააჭირეთ ორჯერ"
                onDoubleClick={start}
                onKeyDown={(e) => e.key === 'Enter' && start()}
            >
                {text || <span className="text-muted">—</span>}
            </div>
        );
    }

    if (options) {
        return (
            <Select
                autoFocus
                defaultOpen
                style={{ width: '100%' }}
                value={draft}
                options={options}
                onChange={(next) => finish(next)}
                onBlur={() => finish(value, false)}
                onKeyDown={(e) => e.key === 'Escape' && finish(value, false)}
            />
        );
    }

    return (
        <Input
            autoFocus
            value={draft ?? ''}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => finish(draft)}
            onPressEnter={() => finish(draft)}
            onKeyDown={(e) => e.key === 'Escape' && finish(value, false)}
        />
    );
};

const errorText = (e, fallback) => {
    const data = e?.response?.data;
    return Object.values(data?.errors ?? {})[0]?.[0] || data?.message || fallback;
};

export default function Dictionary() {
    const http = useHttp();
    const { state } = useContext(Context);
    const requestId = useRef(0);

    const [rows, setRows] = useState([]);
    const [rowCount, setRowCount] = useState(0);
    const [languages, setLanguages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [selectedIds, setSelectedIds] = useState([]);
    const [searchText, setSearchText] = useState("");
    const [query, setQuery] = useState({ page: 1, pageSize: 50, search: "", dateFrom: "", dateTo: "" });
    // dialog: { row?, word, value, language_id, languages } – row მხოლოდ თარგმნისას
    const [dialog, setDialog] = useState(null);

    const translate = (key) =>
        LangData[key]?.[state.lang.code] ??
        LangData[key]?.[localStorage.getItem("lang")];

    const languageOptions = useMemo(
        () => languages.map((item) => ({ value: Number(item.id), label: item.label })),
        [languages]
    );

    const loadData = useCallback(() => {
        const current = ++requestId.current;
        setLoading(true);

        const params = { page: query.page, per_page: query.pageSize };
        if (query.search) params.search = query.search;
        if (query.dateFrom) params.date_from = query.dateFrom;
        if (query.dateTo) params.date_to = query.dateTo;

        http.get("dictionary", { params }).then((res) => {
            if (current !== requestId.current) return;
            const data = res.data;
            if (!data.data?.length && query.page > 1 && data.last_page < query.page) {
                setQuery((prev) => ({ ...prev, page: Math.max(data.last_page, 1) }));
                return;
            }
            setRows((data.data || []).map((item) => ({
                // ერთ სიტყვას ყოველ ენაზე თავისი რიგი აქვს
                key: `${item.id}-${item.translation_id}`,
                id: item.id,
                translation_id: item.translation_id,
                word: item.word,
                value: item.value,
                language_id: item.language_id,
                created_at: item.created_at
                    ? new Date(item.created_at).toLocaleDateString("ka-GE", {
                        year: "numeric",
                        month: "2-digit",
                        day: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                    })
                    : "",
            })));
            setRowCount(data.total || 0);
        }).catch((err) => {
            console.error(err);
            if (current === requestId.current) toast.error("ლექსიკონი ვერ ჩაიტვირთა");
        }).finally(() => {
            if (current === requestId.current) setLoading(false);
        });
    }, [query]);

    useEffect(() => {
        http.get("languages")
            .then((res) => setLanguages(res.data.data))
            .catch((err) => console.error(err));
    }, []);

    useEffect(() => {
        setSelectedIds([]);
        loadData();
    }, [loadData]);

    const changeQuery = (changes) => setQuery((prev) => ({ ...prev, page: 1, ...changes }));

    useEffect(() => {
        const search = searchText.trim();
        if (search === query.search) return undefined;
        const timer = setTimeout(() => changeQuery({ search }), 400);
        return () => clearTimeout(timer);
    }, [searchText]);

    const createRow = async (row) => {
        const alreadyTranslated = (res) =>
            toast.warning(res.data.message || "ეს სიტყვა უკვე ნათარგმნია არჩეულ ენაზე");

        setSaving(true);
        try {
            const res = await http.post("dictionary", row);
            if (res.status === 208) {
                alreadyTranslated(res);
                return;
            }
            setDialog(null);
            loadData();
            toast.success("ჩანაწერი დაემატა!");
        } catch (e) {
            toast.error(errorText(e, "ვერ დაემატა!"));
        } finally {
            setSaving(false);
        }
    };

    const updateRow = async (row) => {
        const previous = rows.find((item) => item.key === row.key);
        const replace = (next) => setRows((prev) => prev.map((x) => (x.key === row.key ? next : x)));
        replace(row);
        try {
            const { id, translation_id, word, value, language_id } = row;
            await http.put(`dictionary/update/${id}`, { translation_id, word, value, language_id });
            toast.success("ჩანაწერი განახლდა!");
            // აბრევიატურა საერთოა სიტყვის ყველა ენისთვის
            loadData();
        } catch (e) {
            console.error(e);
            replace(previous);
            toast.error(errorText(e, "ვერ განახლდა!"));
        }
    };

    const deleteRows = async (keys) => {
        let failed = 0;
        for (const { id, translation_id } of rows.filter((row) => keys.includes(row.key))) {
            try {
                await http.delete(`dictionary/delete/${id}`, { params: { translation_id } });
            } catch (e) {
                console.error(e);
                failed += 1;
            }
        }
        if (failed) toast.error(`${failed} ჩანაწერი ვერ წაიშალა`);
        setSelectedIds([]);
        loadData();
    };

    const handleCreate = () => setDialog({
        word: "",
        value: "",
        language_id: languageOptions[0]?.value,
        languages: languageOptions,
    });

    const handleTranslate = (row) => {
        http.get("dictionary/languages-for-word", { params: { word: row.word } }).then((res) => {
            const existing = (res.data || []).map(Number);
            const available = languageOptions.filter((item) => !existing.includes(item.value));
            if (!available.length) {
                toast.info("ეს აბრევიატურა უკვე ყველა ენაზეა ნათარგმნი!");
                return;
            }
            setDialog({ row, word: row.word, value: "", language_id: available[0].value, languages: available });
        }).catch(() => {
            toast.error("ენების ჩატვირთვა ვერ მოხერხდა");
        });
    };

    const submitDialog = () => {
        const word = dialog.row ? dialog.word : dialog.word.trim();
        const value = dialog.value.trim();
        if (!word || !value || !dialog.language_id) {
            toast.error("შეავსე ყველა ველი!");
            return;
        }
        createRow({
            ...(dialog.row ? { id: dialog.row.id } : {}),
            word,
            value,
            language_id: Number(dialog.language_id),
        });
    };

    const handleDeleteSelected = () => {
        feedback.modal.confirm({
            title: "დარწმუნებული ხარ?",
            content: `მონიშნული ჩანაწერები (${selectedIds.length}) წაიშლება!`,
            okText: "დიახ, წაშლა",
            cancelText: "გაუქმება",
            centered: true,
            okButtonProps: { danger: true },
            onOk: () => deleteRows(selectedIds),
        });
    };

    const handleClearFilters = () => {
        setSearchText("");
        changeQuery({ search: "", dateFrom: "", dateTo: "" });
    };

    const editable = (field, options) => (value, row) => (
        <EditableCell
            value={value}
            options={options}
            onSave={(next) => updateRow({ ...row, [field]: next })}
        />
    );

    const columns = [
        { title: "ID", dataIndex: "id", width: 80, sorter: (a, b) => a.id - b.id },
        { title: "Abbr", dataIndex: "word", render: editable("word"), sorter: (a, b) => String(a.word ?? "").localeCompare(String(b.word ?? "")) },
        { title: "Word", dataIndex: "value", render: editable("value"), sorter: (a, b) => String(a.value ?? "").localeCompare(String(b.value ?? "")) },
        { title: "Language", dataIndex: "language_id", width: 180, render: editable("language_id", languageOptions) },
        { title: "Created", dataIndex: "created_at", width: 180 },
        {
            title: "",
            key: "actions",
            width: 120,
            align: "right",
            render: (_, row) => (
                <Button size="small" icon={<TranslationOutlined />} onClick={() => handleTranslate(row)}>თარგმნა</Button>
            ),
        },
    ];

    return (
        <Card
            title={translate("dictionary_title") || "ლექსიკონი"}
            extra={
                <Space wrap>
                    {selectedIds.length > 0 && (
                        <Button danger icon={<DeleteOutlined />} onClick={handleDeleteSelected}>
                            მონიშნულის წაშლა ({selectedIds.length})
                        </Button>
                    )}
                    <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>დამატება</Button>
                </Space>
            }
        >
            <Row gutter={[12, 12]} className="filter-row">
                <Col xs={24} lg={8}>
                    <Input
                        allowClear
                        prefix={<SearchOutlined />}
                        placeholder="ძებნა..."
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                    />
                </Col>
                <Col xs={12} lg={4}>
                    <DatePicker
                        style={{ width: "100%" }}
                        placeholder="თარიღიდან"
                        format="DD/MM/YYYY"
                        value={query.dateFrom ? dayjs(query.dateFrom) : null}
                        onChange={(value) => changeQuery({ dateFrom: value ? value.format("YYYY-MM-DD") : "" })}
                    />
                </Col>
                <Col xs={12} lg={4}>
                    <DatePicker
                        style={{ width: "100%" }}
                        placeholder="თარიღამდე"
                        format="DD/MM/YYYY"
                        value={query.dateTo ? dayjs(query.dateTo) : null}
                        onChange={(value) => changeQuery({ dateTo: value ? value.format("YYYY-MM-DD") : "" })}
                    />
                </Col>
                <Col xs={12} lg={4}>
                    <Button block icon={<ClearOutlined />} onClick={handleClearFilters}>გასუფთავება</Button>
                </Col>
                <Col xs={12} lg={4}>
                    <Button block icon={<ReloadOutlined />} onClick={loadData}>განახლება</Button>
                </Col>
            </Row>

            <Table
                rowKey="key"
                size="middle"
                columns={columns}
                dataSource={rows}
                loading={loading}
                scroll={{ x: 900 }}
                rowSelection={{ selectedRowKeys: selectedIds, onChange: setSelectedIds }}
                pagination={{
                    current: query.page,
                    pageSize: query.pageSize,
                    total: rowCount,
                    showSizeChanger: true,
                    pageSizeOptions: [25, 50, 100],
                    showTotal: (total) => `სულ: ${total}`,
                    onChange: (page, pageSize) => setQuery((prev) => ({
                        ...prev,
                        page: pageSize !== prev.pageSize ? 1 : page,
                        pageSize,
                    })),
                }}
            />

            <Modal
                open={Boolean(dialog)}
                title={dialog?.row ? `"${dialog.word}" - სხვა ენაზე თარგმნა` : "ახალი ჩანაწერი"}
                okText="შენახვა"
                cancelText="გაუქმება"
                confirmLoading={saving}
                onOk={submitDialog}
                onCancel={() => setDialog(null)}
            >
                {dialog && (
                    <Form component={false} layout="vertical">
                        <FieldBlock label="Abbr (აბრევიატურა)" required htmlFor="dictionary-word">
                            <Input
                                id="dictionary-word"
                                disabled={Boolean(dialog.row)}
                                value={dialog.word}
                                onChange={(e) => setDialog((prev) => ({ ...prev, word: e.target.value }))}
                            />
                        </FieldBlock>
                        <FieldBlock label={dialog.row ? "თარგმანი" : "Word (სიტყვა)"} required htmlFor="dictionary-value">
                            <Input
                                id="dictionary-value"
                                value={dialog.value}
                                onChange={(e) => setDialog((prev) => ({ ...prev, value: e.target.value }))}
                                onPressEnter={submitDialog}
                            />
                        </FieldBlock>
                        <FieldBlock label="ენა" required htmlFor="dictionary-language">
                            <Select
                                id="dictionary-language"
                                style={{ width: "100%" }}
                                value={dialog.language_id}
                                options={dialog.languages}
                                onChange={(language_id) => setDialog((prev) => ({ ...prev, language_id }))}
                            />
                        </FieldBlock>
                    </Form>
                )}
            </Modal>
        </Card>
    );
}
