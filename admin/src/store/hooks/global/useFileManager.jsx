import React, { useContext, useEffect, useState } from 'react';
import { Button, Modal, Spin, Tooltip } from 'antd';
import { CheckOutlined, CloudUploadOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { useParams } from "react-router-dom";
import MediaList from "../../../modules/media/mediaList";
import EntitySelect from "../../../components/ui/EntitySelect";
import { FieldBlock } from "../../../components/ui/FormFields";
import { FileEndpoint } from "../../../common/envExtetions.js";
import useHttp from "../http/useHttp";
import { Context } from "../../context/context";

/**
 * editing – true, როცა updateData უკვე შენახული ჩანაწერის ფოტოებია.
 * ნაგულისხმევად რედაქტირების რეჟიმი მისამართის :id პარამეტრით განისაზღვრება.
 */
const UseFileManager = ({ coverTypes, updateData, editing }) => {
    const http = useHttp();
    const { state, dispatch } = useContext(Context);
    const params = useParams();
    const isEditing = editing ?? Boolean(params.id);
    const [fileManagerPopup, setFileManagerPopup] = useState(false);
    const [covers, setCovers] = useState(updateData ?? []);
    const [loadingCovers, setLoadingCovers] = useState(false);

    const selectedCovers = Array.isArray(state.selected_covers) ? state.selected_covers : [];
    const cartSize = Array.isArray(state.cart) ? state.cart.length : 0;

    const getCover = () => {
        setFileManagerPopup(false);
        if (!cartSize) return;
        setLoadingCovers(true);
        http.post(`covers`, {
            id: state.cart.toString()
        }).then((response) => {
            if (response.status === 200) {
                setCovers((prev) => [
                    ...response.data.data.filter((u) => !prev.some((g) => g.id === u.id)),
                    ...prev,
                ]);
            }
        }).catch((err) => {
            console.error(err);
        }).finally(() => {
            setLoadingCovers(false);
        });
    };

    useEffect(() => {
        const data = updateData ?? [];
        if (isEditing) {
            setCovers(data);
            dispatch({ type: 'CART', payload: data.map((item) => `${item.id}`) });
            dispatch({ type: 'SELECTED_COVERS', payload: data.map((item) => ({ coverType: item.cover_type, id: item.id })) });
        } else {
            setCovers([]);
            dispatch({ type: 'SELECTED_COVERS', payload: [] });
        }
    }, [updateData, state.form_active_lang, params.id, isEditing]);

    const handleChangeSelectCoverTypes = (coverType, id) => {
        dispatch({
            type: 'SELECTED_COVERS',
            payload: [...selectedCovers.filter((x) => x.id !== id), { coverType, id }],
        });
    };

    const deleteCovers = (id) => {
        setCovers((prev) => prev.filter((e) => parseInt(e.id) !== parseInt(id)));
        dispatch({ type: 'SELECTED_COVERS', payload: selectedCovers.filter((e) => parseInt(e.id) !== parseInt(id)) });
    };

    // ფონზე დაჭერა, ისევე როგორც ადრე, ადასტურებს არჩევანს; ✕ და Esc მხოლოდ ხურავს ფანჯარას
    const handleCancel = (e) => {
        if (e?.target?.classList?.contains('ant-modal-wrap')) {
            getCover();
        } else {
            setFileManagerPopup(false);
        }
    };

    const typeOptions = (coverTypes ?? []).map((item) => ({ value: item.id, label: item.description }));

    return (
        <FieldBlock label="ფოტოს არჩევა">
            <Spin spinning={loadingCovers}>
                {!covers.length ? (
                    <button type="button" className="cover-empty" onClick={() => setFileManagerPopup(true)}>
                        <CloudUploadOutlined />
                        <span>ფაილების არჩევა</span>
                    </button>
                ) : (
                    <div className="cover-grid">
                        {covers.map((item) => {
                            const coverType = selectedCovers.find((x) => x.id === item.id)?.coverType;
                            return (
                                <div key={item.id} className="cover-item">
                                    <div className="cover-image">
                                        <img
                                            src={`${FileEndpoint}/${item.output_path}`}
                                            alt={item.name ?? ''}
                                            title="ფაილების მენეჯერის გახსნა"
                                            onClick={() => setFileManagerPopup(true)}
                                        />
                                        <Tooltip title="ამოღება">
                                            <Button
                                                danger
                                                type="primary"
                                                size="small"
                                                icon={<DeleteOutlined />}
                                                aria-label="ფოტოს ამოღება"
                                                onClick={() => deleteCovers(item.id)}
                                            />
                                        </Tooltip>
                                    </div>
                                    <EntitySelect
                                        size="small"
                                        placeholder="ტიპი"
                                        aria-label="ფოტოს ტიპი"
                                        showSearch={false}
                                        status={coverType ? undefined : 'warning'}
                                        value={coverType}
                                        options={typeOptions}
                                        onChange={(value) => handleChangeSelectCoverTypes(value, item.id)}
                                    />
                                </div>
                            );
                        })}
                        <button type="button" className="cover-add" onClick={() => setFileManagerPopup(true)} aria-label="ფოტოს დამატება">
                            <PlusOutlined />
                        </button>
                    </div>
                )}
            </Spin>
            {covers.some((item) => !selectedCovers.find((x) => x.id === item.id)?.coverType) && (
                <div className="cover-hint">ფოტო რომ შეინახოს, აირჩიეთ მისი ტიპი</div>
            )}

            <Modal
                open={fileManagerPopup}
                title="ფოტოს არჩევა"
                width="min(1200px, 94vw)"
                centered
                destroyOnHidden
                onCancel={handleCancel}
                styles={{ body: { height: 'calc(85vh - 130px)' } }}
                footer={[
                    <Button key="cancel" onClick={() => setFileManagerPopup(false)}>გაუქმება</Button>,
                    <Button key="ok" type="primary" icon={<CheckOutlined />} disabled={!cartSize} onClick={getCover}>
                        არჩევა{cartSize ? ` (${cartSize})` : ''}
                    </Button>,
                ]}
            >
                <MediaList isModal />
            </Modal>
        </FieldBlock>
    );
};

export default UseFileManager;
