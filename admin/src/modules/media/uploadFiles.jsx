import { useContext, useState } from "react";
import { Button, Progress, Space, Upload } from 'antd';
import { CloseOutlined, CloudUploadOutlined } from '@ant-design/icons';
import { Context } from '../../store/context/context';
import { requestErrorAlert } from "../../store/hooks/global/useAlert";
import toast, { feedback } from "../../components/ui/feedback";

const UploadFiles = ({ request }) => {
    const { dispatch } = useContext(Context);
    const [selectFile, setSelectFile] = useState([]);
    const [loading, setLoading] = useState(false);
    const [percent, setPercent] = useState(0);

    const upload = (files) => {
        const formData = new FormData();
        files.forEach((file) => formData.append("file[]", file, file.name));

        setLoading(true);
        setPercent(0);
        request.post(`image/resize?w=60%&folder_id=1`, formData, {
            onUploadProgress: (e) => e.total && setPercent(Math.round((e.loaded / e.total) * 100)),
        }).then((response) => {
            if (response.status === 200 || response.status === 201) {
                dispatch({ type: 'UPLOAD_STATUS', payload: response.status + `_${new Date().getTime()}` });
                toast.success('ფაილი აიტვირთა!');
            }
        }).catch(requestErrorAlert).finally(() => {
            setLoading(false);
        });
    };

    const onFileUpload = () => {
        const files = selectFile;
        feedback.modal.confirm({
            title: 'დარწმუნებული ხართ?',
            content: 'ნამდვილად გსურთ ატვირთოთ ?',
            okText: 'ატვირთვა',
            cancelText: 'გაუქმება',
            centered: true,
            onOk: () => {
                setSelectFile([]);
                upload(files);
            },
            onCancel: () => {
                setSelectFile([]);
                toast('ფაილის ატვირთვა გაუქმდა');
            },
        });
    };

    if (loading) {
        return (
            <div style={{ minWidth: 200 }}>
                ფაილი იტვირთება...
                <Progress percent={percent} size="small" status="active" />
            </div>
        );
    }

    if (selectFile.length > 0) {
        return (
            <Space wrap>
                <span>არჩეულია {selectFile.length} ფაილი</span>
                <Button type="primary" icon={<CloudUploadOutlined />} onClick={onFileUpload}>ატვირთვა</Button>
                <Button icon={<CloseOutlined />} aria-label="არჩევანის გაუქმება" onClick={() => setSelectFile([])} />
            </Space>
        );
    }

    return (
        <Upload
            multiple
            showUploadList={false}
            beforeUpload={(file, fileList) => {
                setSelectFile(fileList);
                return false;
            }}
        >
            <Button type="primary" icon={<CloudUploadOutlined />}>აირჩიე ფაილი</Button>
        </Upload>
    );
};

export default UploadFiles;
