import {useParams, useSearchParams} from "react-router-dom";
import ReadingExam from "../../components/sections/reading/reading-test/ReadingExam.jsx";
import PartSelectionPage from "../../components/sections/PartSelectionPage.jsx";
import {useEffect, useState} from "react";
import { getAccessToken } from "../../services/authApi";
import API_URL from "../../constant/apiConfig";

const ReadingExamPage = () =>{
    const [ReadingTest, setReadingTest] = useState(null);

    const {examid} = useParams();
    const [sp] = useSearchParams()
    const mode = sp.get("mode");
    const part = sp.get("part");
    const attemptId = sp.get("attemptId");
    useEffect(() => {
        const fetchdata = async () => {
            const token = getAccessToken();
            const response = await fetch(`${API_URL}/reading-tests/${examid}`,{
                headers:{Authorization: `Bearer ${token}`}
            });
            const data = await response.json();
            setReadingTest(data);
        }
        fetchdata();
    },[])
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
    else if(part!=null){
        return <ReadingExam mode="practice" part={part} ReadingTest={ReadingTest}/>
    }
    else return <PartSelectionPage examid={examid} type="reading" ReadingTest={ReadingTest}/>
}
export default ReadingExamPage;