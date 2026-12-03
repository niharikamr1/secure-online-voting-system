package com.voting.exception;

public class DuplicateVoterIdException extends RuntimeException {

    public DuplicateVoterIdException(String message) {
        super(message);
    }
}
