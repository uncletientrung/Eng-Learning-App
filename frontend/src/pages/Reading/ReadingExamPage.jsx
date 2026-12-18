import {Link, useParams, useSearchParams} from "react-router-dom";
import ReadingExam from "../../components/sections/reading/reading-test/ReadingExam.jsx";
import PartSelectionPage from "../../components/sections/PartSelectionPage.jsx";
import {useEffect, useState} from "react";
import { getAccessToken } from "../../services/authApi";
import API_URL from "../../constant/apiConfig";

const ReadingExamPage = () =>{
    const [ReadingTest, setReadingTest] = useState(null);
    const [loadError, setLoadError] = useState('');

    const {examid} = useParams();
    const [sp] = useSearchParams()
    const mode = sp.get("mode");
    const part = sp.get("part");
    const attemptId = sp.get("attemptId");
    useEffect(() => {
        const fetchdata = async () => {
            try {
                const token = getAccessToken();
                const response = await fetch(`${API_URL}/reading-tests/${examid}`,{
                    headers:{Authorization: `Bearer ${token}`}
                });
                if (!response.ok) throw new Error(`Lỗi HTTP: ${response.status}`);
                setReadingTest(await response.json());
            } catch (error) {
                console.error('Lỗi tải dữ liệu:', error);
                setLoadError('Không thể tải đề Reading. Vui lòng thử lại sau.');
            }
        }
        fetchdata();
    },[examid])
    if (loadError) {
        return <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center font-bold text-red-700">
            {loadError}
            <Link to="/reading" className="text-brand-dark underline underline-offset-4">Về danh sách đề</Link>
        </div>
    }
    if (mode === "review") {
        return <ReadingExam
            mode="review"
            part={part}
            ReadingTest={ReadingTest}
            attemptId={attemptId}
        />
    }
    else if(mode==="full_test"){
        return <ReadingExam mode="full_test"  ReadingTest={ReadingTest}/>
    }
    // Luyện cả đề: như đi thi nhưng không giới hạn giờ.
    else if(mode==="full_practice"){
        return <ReadingExam mode="full_practice" ReadingTest={ReadingTest}/>
    }
    else if(part!=null){
        return <ReadingExam mode="practice" part={part} ReadingTest={ReadingTest}/>
    }
    else return <PartSelectionPage examid={examid} type="reading" ReadingTest={ReadingTest}/>
}
export default ReadingExamPage;