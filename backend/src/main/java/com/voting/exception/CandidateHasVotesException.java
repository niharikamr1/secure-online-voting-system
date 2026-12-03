package com.voting.exception;

public class CandidateHasVotesException extends RuntimeException {

    public CandidateHasVotesException(String message) {
        super(message);
    }
}
