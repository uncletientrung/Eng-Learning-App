import {useEffect} from "react";
import {useNavigate} from "react-router-dom";
import {GoogleLogin} from "../../services/authApi.js";

const CallBackGooglePage = () =>{
    const navigate = useNavigate();
    useEffect( () => {
        const getdata = async () =>{
        const data = await GoogleLogin();
            if (data.requireLink) {
                navigate('/link-account', {
                    replace: true,
                    state: {
                        email: data.user.email
                    }
                });
            return;
        }
        console.log(data);
            navigate(location.state?.from || '/', { replace: true });
        }
        getdata();
        }
    ,[])
    return (
        <>
            <h1>
                Đang gọi dữ liệu Google
            </h1>
        </>
    )
}
export default CallBackGooglePage;