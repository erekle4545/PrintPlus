import Axios from "./useAxios";

// ინტერცეპტორი რეგისტრირდება ერთხელ, მოდულის ჩატვირთვისას
Axios.interceptors.request.use(
    (config) => {
        config.headers.authorization = `Bearer ` + localStorage.getItem('token');
        return config;
    },
    (error) => Promise.reject(error)
);

const UseHttp = () => Axios;

export default UseHttp;
