import React from 'react';
import { Image } from 'antd';
import { PictureOutlined } from '@ant-design/icons';
import { FileEndpoint } from '@/common/envExtetions.js';

/** სურათის მინიატურა გადიდებით; სურათის გარეშე აჩვენებს ხატულას */
const Thumb = ({ path, alt = '', size = 56 }) => {
    if (!path) {
        return (
            <span className="thumb-empty" style={{ width: size, height: size }}>
                <PictureOutlined />
            </span>
        );
    }
    return (
        <Image
            src={`${FileEndpoint}/${path}`}
            alt={alt}
            width={size}
            height={size}
            style={{ objectFit: 'cover', borderRadius: 6 }}
            preview={{ mask: false }}
        />
    );
};

export default Thumb;
